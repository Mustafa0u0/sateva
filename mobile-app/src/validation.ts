import { SupportedLanguage, getTranslations } from './i18n';

export type RegisterFormState = {
  fullName: string;
  phone: string;
  email: string;
  pin: string;
  confirmPin: string;
  acceptTerms: boolean;
  acceptPrivacy: boolean;
  acceptLocation: boolean;
};

export type LoginFormState = {
  phone: string;
  pin: string;
};

export type ProfileFormState = {
  fullName: string;
  email: string;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateRegisterForm = (form: RegisterFormState, language: SupportedLanguage) => {
  const t = getTranslations(language);
  const errors: Record<string, string> = {};

  if (!form.fullName.trim()) {
    errors.full_name = t.validationName;
  }

  if (!form.phone.trim() || form.phone.trim().length < 6) {
    errors.phone = t.validationPhone;
  }

  if (!form.email.trim()) {
    errors.email = t.validationEmail;
  } else if (!emailPattern.test(form.email.trim())) {
    errors.email = t.validationEmail;
  }

  if (!/^\d{4,6}$/.test(form.pin.trim())) {
    errors.pin = t.validationPin;
  }

  if (form.pin.trim() !== form.confirmPin.trim()) {
    errors.confirm_pin = t.validationPinConfirm;
  }

  if (!form.acceptTerms) {
    errors.terms = t.validationTerms;
  }

  if (!form.acceptPrivacy) {
    errors.privacy = t.validationPrivacy;
  }

  if (!form.acceptLocation) {
    errors.location = t.validationLocation;
  }

  return errors;
};

export const validateProfileForm = (form: ProfileFormState, language: SupportedLanguage) => {
  const t = getTranslations(language);
  const errors: Record<string, string> = {};

  if (!form.fullName.trim()) {
    errors.full_name = t.validationName;
  }

  if (form.email.trim() && !emailPattern.test(form.email.trim())) {
    errors.email = t.validationEmail;
  }

  return errors;
};

export const validateLoginForm = (form: LoginFormState, language: SupportedLanguage) => {
  const t = getTranslations(language);
  const errors: Record<string, string> = {};

  if (!form.phone.trim()) {
    errors.phone = t.validationPhone;
  }

  if (!/^\d{4,6}$/.test(form.pin.trim())) {
    errors.pin = t.validationPin;
  }

  if (!form.phone.trim() || !form.pin.trim()) {
    errors.form = t.validationLogin;
  }

  return errors;
};
