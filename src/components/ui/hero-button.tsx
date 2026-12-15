import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const heroButtonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 btn-organic",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-golden hover:shadow-branch hover:scale-105",
        golden: "bg-golden-gradient text-tamboril-obsidian font-bold shadow-manifesto-gold hover:shadow-branch hover:scale-105",
        outline: "border border-tamboril-gold/60 bg-transparent text-foreground hover:border-tamboril-gold hover:text-tamboril-gold shadow-soft hover:shadow-manifesto-gold",
        ghost: "text-tamboril-gold hover:bg-tamboril-gold/10 hover:text-tamboril-gold",
        earth: "bg-tamboril-earth text-tamboril-cream shadow-soft hover:bg-tamboril-earth-light hover:text-tamboril-cream hover:shadow-golden",
      },
      size: {
        default: "h-12 px-8 py-3",
        sm: "h-10 px-6 py-2",
        lg: "h-14 px-10 py-4 text-base",
        icon: "h-12 w-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface HeroButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof heroButtonVariants> {
  asChild?: boolean
}

const HeroButton = React.forwardRef<HTMLButtonElement, HeroButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(heroButtonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
HeroButton.displayName = "HeroButton"

export { HeroButton, heroButtonVariants }