import re
from django.core.exceptions import ValidationError
from django.core.validators import validate_email as django_validate_email

MOBILE_NUMBER_REGEX = re.compile(r"^\d{10}$")
STANDARD_EMAIL_REGEX = re.compile(
    r"^(?!.*\.\.)[a-zA-Z0-9](?:[a-zA-Z0-9._%+-]*[a-zA-Z0-9])?@"
    r"[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?"
    r"(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$"
)


def validate_indian_mobile(raw_value):
    """
    Validate a 10-digit mobile number:
    - Only numeric digits (0-9), no alphabets, spaces, or special characters
    - Exactly 10 digits
    Returns (is_valid, cleaned_value, error_message).
    """
    value = "" if raw_value is None else str(raw_value).strip()
    if not value:
        return False, "", "Please enter your mobile number."
    if not value.isdigit():
        return False, value, "Mobile number must contain only numeric digits (0-9)."
    if len(value) != 10 or not MOBILE_NUMBER_REGEX.match(value):
        return False, value, "Please enter a valid 10-digit mobile number."
    return True, value, ""


def validate_email_address(raw_value):
    """
    Validate an email address after trimming surrounding whitespace.
    Ensures valid username, '@' symbol, domain, and TLD without spaces.
    Returns (is_valid, cleaned_email, error_message).
    """
    cleaned = "" if raw_value is None else str(raw_value).strip()
    if not cleaned:
        return False, "", "Please enter your email address."
    if " " in cleaned or not STANDARD_EMAIL_REGEX.match(cleaned):
        return False, cleaned, "Please enter a valid email address (e.g., name@example.com)."
    try:
        django_validate_email(cleaned)
    except ValidationError:
        return False, cleaned, "Please enter a valid email address (e.g., name@example.com)."
    return True, cleaned, ""
