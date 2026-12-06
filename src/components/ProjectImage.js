import React, { useState } from 'react';
import Icon from './Icon';
import { safeUrl } from '../lib/repository';

export default function ProjectImage({ url, title }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const source = safeUrl(url, true);
  if (!source || failedUrl === source) return <div className="project-image-empty artwork"><Icon name="game" size={32} /><span>{source ? 'Image unavailable' : 'No artwork added'}</span></div>;
  return <img className="artwork project-image" src={source} alt={title ? `${title} artwork` : 'Project artwork'} referrerPolicy="no-referrer" onError={() => setFailedUrl(source)} />;
}
