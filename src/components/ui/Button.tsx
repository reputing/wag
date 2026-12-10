import { forwardRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes } from "react";
import { Link } from "react-router-dom";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonStyles = cva("btn", {
  variants: {
    tone: { paper: "", cherry: "btn-cherry", sun: "btn-sun", sky: "btn-sky", ink: "btn-ink" },
    size: { sm: "btn-sm", md: "", lg: "btn-lg" },
  },
  defaultVariants: { tone: "paper", size: "md" },
});

type Variants = VariantProps<typeof buttonStyles>;

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & Variants>(function Button(
  { tone, size, className, type = "button", ...rest },
  ref,
) {
  return <button ref={ref} type={type} className={cn(buttonStyles({ tone, size }), className)} {...rest} />;
});

type LinkProps = Variants & { to?: string; href?: string; external?: boolean } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">;

/** a router link when `to` is given, a plain anchor for `href` */
export const ButtonLink = forwardRef<HTMLAnchorElement, LinkProps>(function ButtonLink({ tone, size, className, to, href, external, children, ...rest }, ref) {
  const cls = cn(buttonStyles({ tone, size }), className);
  if (to) {
    return (
      <Link ref={ref} to={to} className={cls} {...rest}>
        {children}
      </Link>
    );
  }
  return (
    <a ref={ref} href={href} className={cls} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...rest}>
      {children}
    </a>
  );
});
