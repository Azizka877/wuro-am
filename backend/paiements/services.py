import os
import requests
import json

PAYDUNYA_BASE_URL = "https://app.paydunya.com/sandbox-api/v1"  # Sandbox
# En production : "https://app.paydunya.com/api/v1"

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

    print("🔥 Headers envoyés:", {k: v[:10] + "..." for k, v in HEADERS.items()})
    print("🔥 Payload:", json.dumps(payload, indent=2))

    try:
        response = requests.post(
            f"{PAYDUNYA_BASE_URL}/checkout-invoice/create",
            headers=HEADERS,
            json=payload,
            timeout=30
        )
        
        print("🔥 Status HTTP:", response.status_code)
        print("🔥 Réponse brute:", response.text[:500])
        
        data = response.json()
        
        if response.status_code == 200 and data.get("response_code") == "00":
            return {
                "success": True,
                "invoice_url": data.get("response_text", ""),
                "token": data.get("token", ""),
            }
        else:
            error_msg = data.get("response_text", "Erreur inconnue")
            print("🔥 Erreur PayDunya:", error_msg)
            return {"success": False, "error": error_msg}
            
    except requests.exceptions.RequestException as e:
        print("🔥 Exception réseau:", str(e))
        return {"success": False, "error": f"Erreur réseau: {str(e)}"}
    except Exception as e:
        print("🔥 Exception:", str(e))
        return {"success": False, "error": f"Exception: {str(e)}"}