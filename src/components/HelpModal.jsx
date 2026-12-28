import React from 'react';
import { X, PhoneCall, MessageCircle, MapPin, Clock, CheckCircle2 } from 'lucide-react';
import { RESTAURANT_INFO } from '../data/initialData';

export default function HelpModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  const waLink = `https://wa.me/${RESTAURANT_INFO.whatsappNumber}?text=${encodeURIComponent(
    'Hola La Trujilla, necesito ayuda para hacer un pedido.'
  )}`;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="help-modal-title">
      <div className="modal-card help-modal">
        <div className="modal-header">
          <h2 id="help-modal-title">¿Necesita ayuda para pedir?</h2>
          <button type="button" className="btn-close-modal" onClick={onClose} aria-label="Cerrar ayuda">
            <X size={26} aria-hidden="true" />
            <span>Cerrar</span>
          </button>
        </div>

        <p className="modal-intro">
          Pedir en <strong>La Trujilla</strong> es muy sencillo. Siga estos 3 pasos o llámenos y con gusto le
          tomamos el pedido por teléfono.
        </p>

        <ol className="help-steps">
          <li>
            <CheckCircle2 size={26} aria-hidden="true" />
            <div>
              <strong>1. Elija su comida</strong>
              <span>Toque el botón grande “Agregar al pedido” en los platos que desee.</span>
            </div>
          </li>
          <li>
            <CheckCircle2 size={26} aria-hidden="true" />
            <div>
              <strong>2. Revise su pedido</strong>
              <span>Toque “Ver mi pedido”, elija si es domicilio o para recoger y revise el total.</span>
            </div>
          </li>
          <li>
            <CheckCircle2 size={26} aria-hidden="true" />
            <div>
              <strong>3. Escriba su nombre y dirección</strong>
              <span>Confirme el pedido. Si paga en efectivo, nos puede decir con qué billete paga.</span>
            </div>
          </li>
        </ol>

        <div className="help-contact-box">
          <h3>¿Prefiere pedir hablando con una persona?</h3>
          <div className="help-contact-actions">
            <a className="btn-giant btn-green" href={RESTAURANT_INFO.phoneHref}>
              <PhoneCall size={24} aria-hidden="true" />
              <span>Llamar al {RESTAURANT_INFO.phoneDisplay}</span>
            </a>
            <a className="btn-giant btn-whatsapp" href={waLink} target="_blank" rel="noreferrer">
              <MessageCircle size={24} aria-hidden="true" />
              <span>Escribir por WhatsApp</span>
            </a>
          </div>
          <div className="help-meta">
            <p>
              <MapPin size={20} aria-hidden="true" /> {RESTAURANT_INFO.address} — {RESTAURANT_INFO.city}
            </p>
            <p>
              <Clock size={20} aria-hidden="true" /> {RESTAURANT_INFO.hours}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
