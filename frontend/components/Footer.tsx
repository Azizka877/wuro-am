import Logo from "@/components/Logo";
import Link from "next/link";
import { Phone, Mail, MapPin, ArrowRight } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-dark text-white py-16">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid md:grid-cols-4 gap-12 mb-12">
          <div>
            <Logo variant="white" size="md" className="mb-4" />
            <p className="text-slate-400 text-sm leading-relaxed">
              Votre partenaire immobilier de confiance au Sénégal. 
              Des biens vérifiés, un contact direct avec les propriétaires.
            </p>
            <p className="text-slate-500 text-xs mt-3 italic">
              « Wuro Am » — Notre Maison en Pulaar
            </p>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Liens rapides</h4>
            <ul className="space-y-3 text-slate-400 text-sm">
              <li><Link href="/" className="hover:text-white transition-colors">Accueil</Link></li>
              <li><Link href="/biens" className="hover:text-white transition-colors">Biens immobiliers</Link></li>
              <li><Link href="/agents/publier" className="hover:text-white transition-colors">Publier un bien</Link></li>
              <li><Link href="/contact" className="hover:text-white transition-colors">À propos</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Contact</h4>
            <ul className="space-y-3 text-slate-400 text-sm">
              <li className="flex items-center gap-2">
                <Phone size={16} /> +221 77 000 00 00
              </li>
              <li className="flex items-center gap-2">
                <Mail size={16} /> contact@wuroam.sn
              </li>
              <li className="flex items-center gap-2">
                <MapPin size={16} /> Dakar, Sénégal
              </li>
            </ul>
            <Link 
              href="/contact" 
              className="inline-flex items-center gap-1 text-primary text-sm mt-4 hover:underline"
            >
              Nous contacter <ArrowRight size={14} />
            </Link>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Suivez-nous</h4>
            <div className="flex gap-3">
              {["Facebook", "Instagram", "LinkedIn", "WhatsApp"].map((social) => (
                <div key={social} className="w-10 h-10 bg-slate-800 rounded-full flex items-center justify-center hover:bg-primary transition-colors cursor-pointer">
                  <span className="text-xs">{social[0]}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Logo variant="white" size="sm" />
          </div>
          <p className="text-slate-500 text-sm">
            © 2026 Wuro Am. Tous droits réservés.
          </p>
          <div className="flex gap-6 text-slate-500 text-sm">
            <Link href="/confidentialite" className="hover:text-white transition-colors">Politique de confidentialité</Link>
            <Link href="/conditions" className="hover:text-white transition-colors">Conditions d'utilisation</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}