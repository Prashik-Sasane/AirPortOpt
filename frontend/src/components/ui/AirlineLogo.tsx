import React from 'react';

const LOGOS: Record<string, string> = {
  ai: 'air-india.svg', '6e': 'indigo.svg', sg: 'spicejet.svg', uk: 'vistara.svg',
  ix: 'air-india-express.svg', qp: 'akasa-air.svg', qa: 'qatar-airways.svg', ek: 'emirates.svg', ba: 'british-airways.svg',
};

const AirlineLogo: React.FC<{ airlineId?: string; alt: string; className?: string }> = ({ airlineId, alt, className }) => {
  const file = airlineId ? LOGOS[airlineId] : undefined;
  return file ? <img className={className} src={"/airline-logos/" + file} alt={alt + ' logo'} loading="lazy" /> : <span className={className} aria-label={alt}>{alt.slice(0, 2).toUpperCase()}</span>;
};

export default AirlineLogo;
