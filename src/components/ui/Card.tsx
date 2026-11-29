import React from 'react';
import { cn } from '@/lib/utils';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  noPadding?: boolean;
}

export interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export interface CardBodyProps extends React.HTMLAttributes<HTMLDivElement> {
  noPadding?: boolean;
}

export type CardFooterProps = React.HTMLAttributes<HTMLDivElement>;

export function CardHeader({
  title,
  subtitle,
  action,
  className,
  children,
  ...props
}: CardHeaderProps) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-start justify-between gap-3 border-b border-line/70 px-5 py-4',
        className
      )}
      {...props}
    >
      {children ?? (
        <>
          <div className="min-w-0 flex-1">
            {title ? (
              <h3 className="text-base font-semibold text-ink leading-snug">{title}</h3>
            ) : null}
            {subtitle ? <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p> : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </>
      )}
    </div>
  );
}

export function CardBody({ noPadding = false, className, children, ...props }: CardBodyProps) {
  return (
    <div className={cn(!noPadding && 'p-5', className)} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({ className, children, ...props }: CardFooterProps) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 border-t border-gray-100 px-5 py-3.5',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

function CardRoot({
  title,
  subtitle,
  action,
  noPadding = false,
  className,
  children,
  ...props
}: CardProps) {
  const hasHeader = Boolean(title || subtitle || action);

  return (
    <div
      className={cn(
        'rounded-card border border-line/80 bg-white shadow-card transition-shadow duration-200',
        className
      )}
      {...props}
    >
      {hasHeader ? <CardHeader title={title} subtitle={subtitle} action={action} /> : null}
      {hasHeader ? (
        <CardBody noPadding={noPadding}>{children}</CardBody>
      ) : (
        <div className={cn(!noPadding && 'p-5')}>{children}</div>
      )}
    </div>
  );
}

export const Card = Object.assign(CardRoot, {
  Header: CardHeader,
  Body: CardBody,
  Footer: CardFooter,
});
