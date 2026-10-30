import phonenumbers
from django.core.exceptions import ValidationError

MESSAGE_INVALIDE = "Numéro de téléphone invalide."


def valider_telephone(value):
    """
    Valide un numéro au format E.164 (ex: "+221771234567").

    Le frontend envoie déjà de l'E.164 (composant PhoneField) ; ici on
    refuse tout ce qui n'est pas un numéro réellement attribué dans le
    pays de l'indicatif — même pour un POST direct à l'API.
    """
    try:
        numero = phonenumbers.parse(value)
    except phonenumbers.NumberParseException:
        raise ValidationError(MESSAGE_INVALIDE)

    if not phonenumbers.is_valid_number(numero):
        raise ValidationError(MESSAGE_INVALIDE)