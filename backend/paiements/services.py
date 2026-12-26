import os
import requests
from django.db import IntegrityError, transaction
from django.conf import settings
from biens.models import RendezVous  
from datetime import timedelta
from django.utils import timezone

# V-12/SEC-07 (audit 2026-12) : l'URL était codée en dur sur le sandbox — les
# paiements « de production » étaient des factures de test. L'URL est désormais
# pilotée par la variable d'environnement PAYDUNYA_BASE_URL (défaut : sandbox,
# choix sûr). Passage en production : PAYDUNYA_BASE_URL=https://app.paydunya.com/api/v1
PAYDUNYA_BASE_URL = getattr(
    settings, "PAYDUNYA_BASE_URL", "https://app.paydunya.com/sandbox-api/v1"
)

HEADERS = {
    "Content-Type": "application/json",
    "PAYDUNYA-MASTER-KEY": os.getenv("PAYDUNYA_MASTER_KEY", ""),
    "PAYDUNYA-PRIVATE-KEY": os.getenv("PAYDUNYA_PRIVATE_KEY", ""),
    "PAYDUNYA-TOKEN": os.getenv("PAYDUNYA_TOKEN", ""),
}

def creer_facture_visite(paiement, return_url, cancel_url):
    payload = {
        "invoice": {
            "items": [
                {
                    "name": f"Réservation visite - {paiement.bien.titre}",
                    "quantity": 1,
                    "unit_price": str(paiement.montant),
                    "total_price": str(paiement.montant),
                    "description": "Acompte de visite"
                }
            ],
            "total_amount": str(paiement.montant),
            "description": f"Acompte visite pour {paiement.bien.titre}",
            "return_url": return_url,
            "cancel_url": cancel_url,
            "callback_url": os.getenv("PAYDUNYA_WEBHOOK_URL", ""),
            "custom_data": {
                "paiement_id": str(paiement.id),
                "bien_id": str(paiement.bien.id),
                "user_id": str(paiement.user.id),
            }
        },
        "store": {
            "name": "Wuro Am"
        }
    }

    

    try:
        response = requests.post(
            f"{PAYDUNYA_BASE_URL}/checkout-invoice/create",
            headers=HEADERS,
            json=payload,
            timeout=10
        )
        
        
        
        data = response.json()
        
        if response.status_code == 200 and data.get("response_code") == "00":
            return {
                "success": True,
                "invoice_url": data.get("response_text", ""),
                "token": data.get("token", ""),
            }
        else:
            error_msg = data.get("response_text", "Erreur inconnue")
            return {"success": False, "error": error_msg}
            
    except requests.exceptions.RequestException as e:
        return {"success": False, "error": f"Erreur réseau: {str(e)}"}
    except Exception as e:
        return {"success": False, "error": f"Exception: {str(e)}"}
    
    
def verifier_statut_paydunya(token):
    """Vérifie le statut RÉEL d'une facture auprès de PayDunya (serveur → serveur).
    Retourne 'completed', 'cancelled', 'pending', ... ou None si injoignable."""
    if not token:
        return None
    try:
        r = requests.get(
            f"{PAYDUNYA_BASE_URL}/checkout-invoice/confirm/{token}",
            headers=HEADERS,
            timeout=30,
        )
        data = r.json()
        # ⚠️ Le champ exact dépend de la réponse sandbox — teste avec une vraie facture sandbox
        statut = (
            data.get("status")
            or data.get("invoice", {}).get("status")
            or data.get("data", {}).get("invoice", {}).get("status")
            or ""
        )
        return str(statut).lower() or None
    except Exception:
        return None
    



 # ⚠️ ADAPTE selon le rg de l'étape 0


def creer_rdv_apres_paiement(paiement):
    """Crée le RendezVous d'un paiement confirmé. IDEMPOTENT :
    appelé 2× (webhook + statut), il ne crée jamais de doublon.
    Retourne le RDV, ou None si le créneau a été pris entre-temps (→ remboursement)."""
    if paiement.status != 'paye' or not paiement.date_visite:
        return None

    existant = RendezVous.objects.filter(
        bien=paiement.bien, client=paiement.user,
        date=paiement.date_visite, heure=paiement.heure_visite,
        statut__in=['en_attente', 'confirme'],
    ).first()
    if existant:
        return existant                     # déjà créé → ne rien faire

    try:
        with transaction.atomic():
            return RendezVous.objects.create(
                bien=paiement.bien,
                client=paiement.user,
                agent=paiement.bien.agent,
                date=paiement.date_visite,
                heure=paiement.heure_visite,
                notes=paiement.notes or '',
                statut='en_attente',
            )
    except IntegrityError:
        # Course webhook ↔ statut : le RDV a pu naître entre-temps par l'autre entrée
        rdv = RendezVous.objects.filter(
            client=paiement.user, bien=paiement.bien,
            date=paiement.date_visite, heure=paiement.heure_visite,
            statut__in=['en_attente', 'confirme'],
        ).first()
        if rdv:
            return rdv                      # c'était nous-mêmes → RDV existe, pas de remboursement
        # Créneau vraiment pris par un AUTRE client → remboursement
        paiement.status = 'rembourse'
        paiement.save(update_fields=['status'])
        # TODO: remboursement PayDunya + notification client
        return None