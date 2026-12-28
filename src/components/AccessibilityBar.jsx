import React from 'react';
import { Volume2, VolumeX, Contrast, HelpCircle, Type, PhoneCall } from 'lucide-react';
import { RESTAURANT_INFO } from '../data/initialData';

export default function AccessibilityBar({
  textSize,
  onTextSizeChange,
  highContrast,
  onToggleContrast,
  isSpeaking,
  onReadPage,
  onStopSpeaking,
  onOpenHelp,
}) {
  return (
    <div className="a11y-bar" role="region" aria-label="Opciones de accesibilidad y ayuda">
      <div className="a11y-inner">
        <div className="a11y-group" aria-label="Tamaño de letra">
          <span className="a11y-label">
            <Type size={20} aria-hidden="true" />
            <span>Tamaño de letra:</span>
          </span>
          <div className="a11y-segmented" role="group" aria-label="Elegir tamaño de letra">
            <button
              type="button"
              className={`a11y-btn ${textSize === 'normal' ? 'is-active' : ''}`}
              onClick={() => onTextSizeChange('normal')}
              aria-pressed={textSize === 'normal'}
            >
              Normal
            </button>
            <button
              type="button"
              className={`a11y-btn ${textSize === 'large' ? 'is-active' : ''}`}
              onClick={() => onTextSizeChange('large')}
              aria-pressed={textSize === 'large'}
            >
              Grande
            </button>
            <button
              type="button"
              className={`a11y-btn ${textSize === 'xlarge' ? 'is-active' : ''}`}
              onClick={() => onTextSizeChange('xlarge')}
              aria-pressed={textSize === 'xlarge'}
            >
              Muy grande
            </button>
          </div>
        </div>

        <div className="a11y-actions">
          <button
            type="button"
            className={`a11y-btn a11y-btn-icon ${highContrast ? 'is-active' : ''}`}
            onClick={onToggleContrast}
            aria-pressed={highContrast}
          >
            <Contrast size={20} aria-hidden="true" />
            <span>Alto contraste</span>
          </button>

          <button
            type="button"
            className={`a11y-btn a11y-btn-icon ${isSpeaking ? 'is-speaking' : ''}`}
            onClick={isSpeaking ? onStopSpeaking : onReadPage}
          >
            {isSpeaking ? <VolumeX size={20} aria-hidden="true" /> : <Volume2 size={20} aria-hidden="true" />}
            <span>{isSpeaking ? 'Detener voz' : 'Leer en voz alta'}</span>
          </button>

          <button type="button" className="a11y-btn a11y-btn-icon a11y-btn-help" onClick={onOpenHelp}>
            <HelpCircle size={20} aria-hidden="true" />
            <span>Ayuda</span>
          </button>

          <a className="a11y-btn a11y-btn-icon a11y-btn-call" href={RESTAURANT_INFO.phoneHref}>
            <PhoneCall size={20} aria-hidden="true" />
            <span>Llamar</span>
          </a>
        </div>
      </div>
    </div>
  );
}
