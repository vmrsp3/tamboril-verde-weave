import { useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import { Play, Film, Image as ImageIcon } from 'lucide-react';
import ProductImageFallback from '@/components/catalog/ProductImageFallback';
import { EncriptaMediaVideo, EncriptaProductMedia } from '@/types/encripta';

const TRUSTED_EMBED_HOSTS = new Set([
  'www.youtube.com',
  'youtube.com',
  'www.youtube-nocookie.com',
  'player.vimeo.com',
]);

function isSafeMediaUrl(raw?: string | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function getSafeVideoEmbedUrl(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:') return null;
    if (!TRUSTED_EMBED_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

interface HlsVideoPlayerProps {
  url: string;
  poster?: string | null;
  title?: string | null;
}

const HlsVideoPlayer = ({ url, poster, title }: HlsVideoPlayerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !url) return;

    if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
      videoEl.src = url;
      return;
    }

    if (Hls.isSupported()) {
      const hls = new Hls();
      hls.loadSource(url);
      hls.attachMedia(videoEl);
      return () => {
        hls.destroy();
      };
    }
  }, [url]);

  return (
    <video
      ref={videoRef}
      controls
      playsInline
      poster={poster || undefined}
      aria-label={title || 'Vídeo do produto'}
      className="w-full h-full object-contain bg-black"
    />
  );
};

interface GalleryItem {
  id: string;
  kind: 'image' | 'video';
  url: string;
  thumbUrl: string;
  video?: EncriptaMediaVideo;
}

interface ProductMediaGalleryProps {
  productName: string;
  featuredImage: string;
  images: string[];
  media?: EncriptaProductMedia;
  overrideImageUrl?: string | null;
  badges?: React.ReactNode;
  serialBadge?: React.ReactNode;
}

export const ProductMediaGallery = ({
  productName,
  featuredImage,
  images,
  media,
  overrideImageUrl,
  badges,
  serialBadge,
}: ProductMediaGalleryProps) => {
  const items = useMemo<GalleryItem[]>(() => {
    const list: GalleryItem[] = [];
    const seenUrls = new Set<string>();

    const addImage = (url: string, id: string) => {
      if (!url || !isSafeMediaUrl(url) || seenUrls.has(url)) return;
      seenUrls.add(url);
      list.push({ id, kind: 'image', url, thumbUrl: url });
    };

    if (overrideImageUrl) {
      addImage(overrideImageUrl, 'variant-override');
    }

    if (media?.images && media.images.length > 0) {
      const sorted = [...media.images].sort((a, b) => {
        if (a.is_cover && !b.is_cover) return -1;
        if (!a.is_cover && b.is_cover) return 1;
        return (a.order ?? 0) - (b.order ?? 0);
      });
      sorted.forEach((img, idx) => addImage(img.url, img.id || `m-img-${idx}`));
    }

    if (media?.cover_url) {
      addImage(media.cover_url, 'm-cover');
    }

    addImage(featuredImage, 'featured');
    images.forEach((url, idx) => addImage(url, `img-${idx}`));

    const sortedVideos = [...(media?.videos || [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    sortedVideos.forEach((vid, idx) => {
      if (!isSafeMediaUrl(vid.url)) return;
      const safeThumb = isSafeMediaUrl(vid.thumbnail_url)
        ? vid.thumbnail_url!
        : isSafeMediaUrl(featuredImage)
          ? featuredImage
          : '';
      list.push({
        id: vid.id || `vid-${idx}`,
        kind: 'video',
        url: vid.url,
        thumbUrl: safeThumb,
        video: vid,
      });
    });

    return list;
  }, [featuredImage, images, media, overrideImageUrl]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [playingEmbedId, setPlayingEmbedId] = useState<string | null>(null);

  useEffect(() => {
    setActiveIndex(0);
    setPlayingEmbedId(null);
  }, [overrideImageUrl, featuredImage]);

  const activeItem = items[activeIndex] || items[0];

  const renderMainStage = () => {
    if (!activeItem) {
      return <ProductImageFallback name={productName} className="w-full h-full" />;
    }

    if (activeItem.kind === 'image') {
      return (
        <img
          src={activeItem.url}
          alt={productName}
          className="w-full h-full object-cover transition-all duration-500"
        />
      );
    }

    const vid = activeItem.video!;
    if (vid.provider === 'mp4') {
      return (
        <video
          controls
          playsInline
          poster={vid.thumbnail_url || featuredImage || undefined}
          src={vid.url}
          aria-label={vid.title || productName}
          className="w-full h-full object-contain bg-black"
        />
      );
    }

    if (vid.provider === 'hls') {
      return <HlsVideoPlayer url={vid.url} poster={vid.thumbnail_url || featuredImage || undefined} title={vid.title} />;
    }

    // youtube / vimeo: lazy-load thumbnail_url antes do clique e whitelist estrita HTTPS
    if (playingEmbedId === activeItem.id) {
      const safeEmbedSrc = getSafeVideoEmbedUrl(vid.embed_url || vid.url);
      if (!safeEmbedSrc) {
        return <ProductImageFallback name={vid.title || productName} className="w-full h-full" />;
      }
      return (
        <iframe
          src={safeEmbedSrc}
          title={vid.title || `${productName} (${vid.provider})`}
          className="w-full h-full border-0 bg-black"
          sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      );
    }

    const thumbSrc = vid.thumbnail_url || featuredImage || '';
    return (
      <button
        type="button"
        onClick={() => setPlayingEmbedId(activeItem.id)}
        className="relative w-full h-full group focus:outline-none bg-tamboril-obsidian"
        aria-label={vid.title ? `Reproduzir vídeo: ${vid.title}` : 'Reproduzir vídeo do produto'}
      >
        {thumbSrc ? (
          <img
            src={thumbSrc}
            alt={vid.title || productName}
            className="w-full h-full object-cover brightness-75 group-hover:brightness-90 transition-all duration-300"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-tamboril-obsidian via-card to-tamboril-obsidian" />
        )}
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
          <span className="w-16 h-16 rounded-full bg-tamboril-gold/95 text-tamboril-obsidian flex items-center justify-center shadow-manifesto-gold group-hover:scale-110 transition-transform">
            <Play className="h-7 w-7 fill-current ml-1" />
          </span>
          <span className="px-3 py-1 rounded-full bg-black/80 text-tamboril-cream text-xs font-mono border border-white/15">
            {vid.title || `Reproduzir Vídeo (${vid.provider.toUpperCase()})`}
          </span>
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-4">
      <div className="relative rounded-2xl overflow-hidden border border-border/80 bg-card shadow-lg aspect-4/3 sm:aspect-16/10">
        {renderMainStage()}

        {(!activeItem || activeItem.kind === 'image') && badges && (
          <div className="absolute top-4 left-4 flex flex-wrap gap-2 z-10">{badges}</div>
        )}

        {(!activeItem || activeItem.kind === 'image') && serialBadge}
      </div>

      {items.length > 1 && (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {items.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveIndex(idx);
                setPlayingEmbedId(null);
              }}
              className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                activeIndex === idx
                  ? 'border-tamboril-gold shadow-manifesto-gold scale-95'
                  : 'border-border/80 opacity-70 hover:opacity-100'
              }`}
              title={item.kind === 'video' ? item.video?.title || 'Vídeo' : `Imagem ${idx + 1}`}
            >
              {item.thumbUrl ? (
                <img src={item.thumbUrl} alt={`${productName} - mídia ${idx + 1}`} className="w-full h-full object-cover" />
              ) : (
                <ProductImageFallback compact name={productName} className="w-full h-full" />
              )}
              {item.kind === 'video' ? (
                <span className="absolute inset-0 bg-black/45 flex items-center justify-center">
                  <span className="w-8 h-8 rounded-full bg-tamboril-gold text-tamboril-obsidian flex items-center justify-center">
                    <Film className="h-4 w-4" />
                  </span>
                </span>
              ) : (
                <span className="sr-only">
                  <ImageIcon className="h-3 w-3" />
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductMediaGallery;
