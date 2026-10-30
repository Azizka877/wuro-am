# core/validators.py
import os
from django.core.exceptions import ValidationError
from PIL import Image  # déjà installé : requis par ImageField

TAILLE_MAX_OCTETS = 5 * 1024 * 1024  # 5 Mo
EXTENSIONS_VALIDES = [".jpg", ".jpeg", ".png", ".pdf"]


def validate_file_extension(value):
    ext = os.path.splitext(value.name)[1].lower()
    if ext not in EXTENSIONS_VALIDES:
        raise ValidationError("Format non supporté. Utilisez JPG, PNG ou PDF.")


def validate_file_size(value):
    if value.size > TAILLE_MAX_OCTETS:
        raise ValidationError(f"Le fichier ne doit pas dépasser {TAILLE_MAX_OCTETS // (1024 * 1024)} Mo.")


def validate_file_content(value):
    """
    Vérifie le contenu RÉEL du fichier (anti-renommage).
    Un .exe renommé .jpg passe l'extension mais se fait attraper ici.
    """
    mime = getattr(value, "content_type", "") or ""

    if mime.startswith("image/"):
        # Pillow décode réellement l'image → corrompt/fake = rejeté
        try:
            Image.open(value.file).verify()
        except Exception:
            raise ValidationError("Le fichier image est corrompu ou invalide.")
        finally:
            value.file.seek(0)  # indispensable : remet le curseur pour la sauvegarde
    elif mime == "application/pdf":
        # Signature d'un vrai PDF : %PDF-
        header = value.file.read(5)
        value.file.seek(0)
        if header != b"%PDF-":
            raise ValidationError("Le fichier PDF est invalide.")