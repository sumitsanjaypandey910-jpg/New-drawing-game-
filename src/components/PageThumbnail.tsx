import type { ColoringPage } from '../game/types';

interface PageThumbnailProps {
  page: ColoringPage;
  colored?: boolean;
  className?: string;
}

export function PageThumbnail({ page, colored = false, className = '' }: PageThumbnailProps) {
  return (
    <svg
      viewBox="0 0 600 600"
      className={className}
      role="img"
      aria-label={`${page.title}${colored ? ' color reference' : ' outline'}`}
    >
      <rect width="600" height="600" fill={page.backdropColor} />
      {page.regions.map((region) => (
        <path
          key={region.id}
          d={region.path}
          fill={colored ? region.suggestedColor : '#ffffff'}
          stroke={page.inkColor}
          strokeWidth={colored ? 10 : 11}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ))}
      {page.details.map((detail, i) => (
        <path
          key={`${page.id}-d-${i}`}
          d={detail.path}
          fill={detail.fill ?? 'none'}
          stroke={detail.strokeWidth === 0 ? 'none' : (detail.stroke ?? page.inkColor)}
          strokeWidth={detail.strokeWidth ?? 6}
          strokeLinecap={detail.linecap ?? 'round'}
          strokeLinejoin="round"
          opacity={detail.opacity ?? 1}
        />
      ))}
    </svg>
  );
}
