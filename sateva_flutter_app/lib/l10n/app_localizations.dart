import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_ar.dart';
import 'app_localizations_de.dart';
import 'app_localizations_en.dart';
import 'app_localizations_es.dart';
import 'app_localizations_fr.dart';
import 'app_localizations_it.dart';
import 'app_localizations_pt.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
    : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations? of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations);
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
        delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[
    Locale('ar'),
    Locale('de'),
    Locale('en'),
    Locale('es'),
    Locale('fr'),
    Locale('it'),
    Locale('pt'),
  ];

  /// No description provided for @welcomeBack.
  ///
  /// In en, this message translates to:
  /// **'Welcome back'**
  String get welcomeBack;

  /// No description provided for @enterPhoneAndPassword.
  ///
  /// In en, this message translates to:
  /// **'Enter your phone and password'**
  String get enterPhoneAndPassword;

  /// No description provided for @phoneNumber.
  ///
  /// In en, this message translates to:
  /// **'Phone number'**
  String get phoneNumber;

  /// No description provided for @password.
  ///
  /// In en, this message translates to:
  /// **'Password'**
  String get password;

  /// No description provided for @signIn.
  ///
  /// In en, this message translates to:
  /// **'Sign in'**
  String get signIn;

  /// No description provided for @newHere.
  ///
  /// In en, this message translates to:
  /// **'New here? '**
  String get newHere;

  /// No description provided for @browsePlans.
  ///
  /// In en, this message translates to:
  /// **'Browse plans'**
  String get browsePlans;

  /// No description provided for @incorrectPassword.
  ///
  /// In en, this message translates to:
  /// **'Incorrect password. Try again.'**
  String get incorrectPassword;

  /// No description provided for @selectLanguage.
  ///
  /// In en, this message translates to:
  /// **'Select Language'**
  String get selectLanguage;

  /// No description provided for @home.
  ///
  /// In en, this message translates to:
  /// **'Home'**
  String get home;

  /// No description provided for @plans.
  ///
  /// In en, this message translates to:
  /// **'Plans'**
  String get plans;

  /// No description provided for @account.
  ///
  /// In en, this message translates to:
  /// **'Account'**
  String get account;

  /// No description provided for @connect.
  ///
  /// In en, this message translates to:
  /// **'Connect'**
  String get connect;

  /// No description provided for @disconnect.
  ///
  /// In en, this message translates to:
  /// **'Disconnect'**
  String get disconnect;

  /// No description provided for @connected.
  ///
  /// In en, this message translates to:
  /// **'Connected'**
  String get connected;

  /// No description provided for @disconnected.
  ///
  /// In en, this message translates to:
  /// **'Disconnected'**
  String get disconnected;

  /// No description provided for @youAreProtected.
  ///
  /// In en, this message translates to:
  /// **'You are protected'**
  String get youAreProtected;

  /// No description provided for @connectionNotSecure.
  ///
  /// In en, this message translates to:
  /// **'Your connection is not secure'**
  String get connectionNotSecure;

  /// No description provided for @dataUsed.
  ///
  /// In en, this message translates to:
  /// **'Data used'**
  String get dataUsed;

  /// No description provided for @timeRemaining.
  ///
  /// In en, this message translates to:
  /// **'Time remaining'**
  String get timeRemaining;

  /// No description provided for @location.
  ///
  /// In en, this message translates to:
  /// **'Location'**
  String get location;

  /// No description provided for @unknown.
  ///
  /// In en, this message translates to:
  /// **'Unknown'**
  String get unknown;

  /// No description provided for @validUntil.
  ///
  /// In en, this message translates to:
  /// **'Valid until'**
  String get validUntil;

  /// No description provided for @noActivePlan.
  ///
  /// In en, this message translates to:
  /// **'No active plan'**
  String get noActivePlan;

  /// No description provided for @satevaPlans.
  ///
  /// In en, this message translates to:
  /// **'Sateva Plans'**
  String get satevaPlans;

  /// No description provided for @choosePlanSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Choose a plan to continue'**
  String get choosePlanSubtitle;

  /// No description provided for @features.
  ///
  /// In en, this message translates to:
  /// **'Features'**
  String get features;

  /// No description provided for @data.
  ///
  /// In en, this message translates to:
  /// **'Data'**
  String get data;

  /// No description provided for @validity.
  ///
  /// In en, this message translates to:
  /// **'Validity'**
  String get validity;

  /// No description provided for @price.
  ///
  /// In en, this message translates to:
  /// **'Price'**
  String get price;

  /// No description provided for @unlimited.
  ///
  /// In en, this message translates to:
  /// **'Unlimited'**
  String get unlimited;

  /// No description provided for @days.
  ///
  /// In en, this message translates to:
  /// **'days'**
  String get days;

  /// No description provided for @buyNow.
  ///
  /// In en, this message translates to:
  /// **'Buy Now'**
  String get buyNow;

  /// No description provided for @packageDetails.
  ///
  /// In en, this message translates to:
  /// **'Package Details'**
  String get packageDetails;

  /// No description provided for @fullName.
  ///
  /// In en, this message translates to:
  /// **'Full Name'**
  String get fullName;

  /// No description provided for @email.
  ///
  /// In en, this message translates to:
  /// **'Email'**
  String get email;

  /// No description provided for @settings.
  ///
  /// In en, this message translates to:
  /// **'Settings'**
  String get settings;

  /// No description provided for @language.
  ///
  /// In en, this message translates to:
  /// **'Language'**
  String get language;

  /// No description provided for @signOut.
  ///
  /// In en, this message translates to:
  /// **'Sign out'**
  String get signOut;

  /// No description provided for @helpSupport.
  ///
  /// In en, this message translates to:
  /// **'Help & Support'**
  String get helpSupport;

  /// No description provided for @termsAndConditions.
  ///
  /// In en, this message translates to:
  /// **'Terms and Conditions'**
  String get termsAndConditions;

  /// No description provided for @lastUpdated.
  ///
  /// In en, this message translates to:
  /// **'Last updated: June 3, 2026'**
  String get lastUpdated;

  /// No description provided for @termsSection1Title.
  ///
  /// In en, this message translates to:
  /// **'1. Acceptance of Terms'**
  String get termsSection1Title;

  /// No description provided for @termsSection1Body.
  ///
  /// In en, this message translates to:
  /// **'By accessing or using the Sateva mobile application, you agree to be bound by these Terms and Conditions. If you do not agree to all the terms and conditions, then you may not access the service.'**
  String get termsSection1Body;

  /// No description provided for @termsSection2Title.
  ///
  /// In en, this message translates to:
  /// **'2. Privacy Policy'**
  String get termsSection2Title;

  /// No description provided for @termsSection2Body.
  ///
  /// In en, this message translates to:
  /// **'Your privacy is important to us. Our Privacy Policy explains how we collect, use, and protect your personal information when you use our services. By using Sateva, you consent to our data practices.'**
  String get termsSection2Body;

  /// No description provided for @termsSection3Title.
  ///
  /// In en, this message translates to:
  /// **'3. Service Usage'**
  String get termsSection3Title;

  /// No description provided for @termsSection3Body.
  ///
  /// In en, this message translates to:
  /// **'You agree to use the Sateva VPN service only for lawful purposes. You are prohibited from using the service to engage in any illegal activities, distribute malware, or infringe upon the rights of others.'**
  String get termsSection3Body;

  /// No description provided for @termsSection4Title.
  ///
  /// In en, this message translates to:
  /// **'4. Subscriptions and Payments'**
  String get termsSection4Title;

  /// No description provided for @termsSection4Body.
  ///
  /// In en, this message translates to:
  /// **'Sateva offers various subscription plans. Payments are processed securely via our third-party payment providers (e.g., PayPal). All fees are non-refundable unless otherwise required by law.'**
  String get termsSection4Body;

  /// No description provided for @termsSection5Title.
  ///
  /// In en, this message translates to:
  /// **'5. Limitation of Liability'**
  String get termsSection5Title;

  /// No description provided for @termsSection5Body.
  ///
  /// In en, this message translates to:
  /// **'Sateva is provided on an \"as is\" and \"as available\" basis. We do not warrant that the service will be uninterrupted, secure, or error-free. In no event shall Sateva be liable for any indirect, incidental, or consequential damages arising from your use of the service.'**
  String get termsSection5Body;

  /// No description provided for @termsSection6Title.
  ///
  /// In en, this message translates to:
  /// **'6. Changes to Terms'**
  String get termsSection6Title;

  /// No description provided for @termsSection6Body.
  ///
  /// In en, this message translates to:
  /// **'We reserve the right to modify or replace these Terms at any time. We will provide notice of any significant changes. Your continued use of the service after such modifications constitutes your acceptance of the new Terms.'**
  String get termsSection6Body;

  /// No description provided for @termsSection7Title.
  ///
  /// In en, this message translates to:
  /// **'7. Contact Us'**
  String get termsSection7Title;

  /// No description provided for @termsSection7Body.
  ///
  /// In en, this message translates to:
  /// **'If you have any questions about these Terms, please contact our support team at support@sateva.com.'**
  String get termsSection7Body;

  /// No description provided for @back.
  ///
  /// In en, this message translates to:
  /// **'Back'**
  String get back;

  /// No description provided for @continueText.
  ///
  /// In en, this message translates to:
  /// **'Continue'**
  String get continueText;

  /// No description provided for @skip.
  ///
  /// In en, this message translates to:
  /// **'Skip'**
  String get skip;

  /// No description provided for @getStarted.
  ///
  /// In en, this message translates to:
  /// **'Get Started'**
  String get getStarted;

  /// No description provided for @chooseLanguageTitle.
  ///
  /// In en, this message translates to:
  /// **'Choose your language'**
  String get chooseLanguageTitle;

  /// No description provided for @chooseLanguageSubtitle.
  ///
  /// In en, this message translates to:
  /// **'You can change this later in settings.'**
  String get chooseLanguageSubtitle;

  /// No description provided for @locationPermTitle.
  ///
  /// In en, this message translates to:
  /// **'Location Permission'**
  String get locationPermTitle;

  /// No description provided for @locationPermSubtitle.
  ///
  /// In en, this message translates to:
  /// **'We need access to your location to provide you with the best server connection.'**
  String get locationPermSubtitle;

  /// No description provided for @allowLocation.
  ///
  /// In en, this message translates to:
  /// **'Allow Location'**
  String get allowLocation;

  /// No description provided for @maybeLater.
  ///
  /// In en, this message translates to:
  /// **'Maybe Later'**
  String get maybeLater;

  /// No description provided for @selectPackageTitle.
  ///
  /// In en, this message translates to:
  /// **'Select a Package'**
  String get selectPackageTitle;

  /// No description provided for @selectPackageSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Choose the best plan for your needs'**
  String get selectPackageSubtitle;

  /// No description provided for @createAccountTitle.
  ///
  /// In en, this message translates to:
  /// **'Create Account'**
  String get createAccountTitle;

  /// No description provided for @createAccountSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Enter your details to get started'**
  String get createAccountSubtitle;

  /// No description provided for @reviewConfirmTitle.
  ///
  /// In en, this message translates to:
  /// **'Review & Confirm'**
  String get reviewConfirmTitle;

  /// No description provided for @reviewConfirmSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Check your details before continuing'**
  String get reviewConfirmSubtitle;

  /// No description provided for @settingThingsUp.
  ///
  /// In en, this message translates to:
  /// **'Setting things up...'**
  String get settingThingsUp;

  /// No description provided for @creatingAccount.
  ///
  /// In en, this message translates to:
  /// **'Creating your account...'**
  String get creatingAccount;

  /// No description provided for @signUpToContinue.
  ///
  /// In en, this message translates to:
  /// **'Sign up to continue'**
  String get signUpToContinue;

  /// No description provided for @iAgreeToThe.
  ///
  /// In en, this message translates to:
  /// **'I agree to the '**
  String get iAgreeToThe;

  /// No description provided for @termsAndConditionsLower.
  ///
  /// In en, this message translates to:
  /// **'terms and conditions'**
  String get termsAndConditionsLower;

  /// No description provided for @continueToPaypal.
  ///
  /// In en, this message translates to:
  /// **'Continue to PayPal'**
  String get continueToPaypal;

  /// No description provided for @couldNotCreateAccount.
  ///
  /// In en, this message translates to:
  /// **'Could not create account. Try again.'**
  String get couldNotCreateAccount;

  /// No description provided for @selectCountry.
  ///
  /// In en, this message translates to:
  /// **'Select country'**
  String get selectCountry;

  /// No description provided for @searchCountryCode.
  ///
  /// In en, this message translates to:
  /// **'Search country or code'**
  String get searchCountryCode;

  /// No description provided for @noMatchesFor.
  ///
  /// In en, this message translates to:
  /// **'No matches for \"{query}\".'**
  String noMatchesFor(String query);

  /// No description provided for @fastInternet.
  ///
  /// In en, this message translates to:
  /// **'Fast internet, anywhere you go'**
  String get fastInternet;

  /// No description provided for @internetOnDemand.
  ///
  /// In en, this message translates to:
  /// **'Internet on demand'**
  String get internetOnDemand;

  /// No description provided for @alreadyHaveAccount.
  ///
  /// In en, this message translates to:
  /// **'Already have an account? Log in'**
  String get alreadyHaveAccount;

  /// No description provided for @tapToDisconnect.
  ///
  /// In en, this message translates to:
  /// **'Tap to disconnect'**
  String get tapToDisconnect;

  /// No description provided for @connectingEllipsis.
  ///
  /// In en, this message translates to:
  /// **'Connecting…'**
  String get connectingEllipsis;

  /// No description provided for @disconnectingEllipsis.
  ///
  /// In en, this message translates to:
  /// **'Disconnecting…'**
  String get disconnectingEllipsis;

  /// No description provided for @tunnelIsOffTapToConnect.
  ///
  /// In en, this message translates to:
  /// **'Tunnel is off\nTap to connect'**
  String get tunnelIsOffTapToConnect;

  /// No description provided for @dataLeft.
  ///
  /// In en, this message translates to:
  /// **'Data left'**
  String get dataLeft;

  /// No description provided for @timeLeft.
  ///
  /// In en, this message translates to:
  /// **'Time left'**
  String get timeLeft;

  /// No description provided for @reconnect.
  ///
  /// In en, this message translates to:
  /// **'Reconnect'**
  String get reconnect;

  /// No description provided for @pickAPlanToGetOnline.
  ///
  /// In en, this message translates to:
  /// **'Pick a plan to get online.'**
  String get pickAPlanToGetOnline;

  /// No description provided for @planEnded.
  ///
  /// In en, this message translates to:
  /// **'Plan ended'**
  String get planEnded;

  /// No description provided for @renewThisPlan.
  ///
  /// In en, this message translates to:
  /// **'Renew this plan'**
  String get renewThisPlan;

  /// No description provided for @chooseNewPlan.
  ///
  /// In en, this message translates to:
  /// **'Choose new plan'**
  String get chooseNewPlan;

  /// No description provided for @payOnlyForWhatYouNeed.
  ///
  /// In en, this message translates to:
  /// **'Pay only for what you need.'**
  String get payOnlyForWhatYouNeed;

  /// No description provided for @couldNotLoadPlans.
  ///
  /// In en, this message translates to:
  /// **'Couldn\'t load plans'**
  String get couldNotLoadPlans;

  /// No description provided for @pullDownToRetry.
  ///
  /// In en, this message translates to:
  /// **'Pull down to retry'**
  String get pullDownToRetry;

  /// No description provided for @noPlansAvailableRightNow.
  ///
  /// In en, this message translates to:
  /// **'No plans available right now.'**
  String get noPlansAvailableRightNow;

  /// No description provided for @noPlansMatchFilter.
  ///
  /// In en, this message translates to:
  /// **'No plans match your filter.'**
  String get noPlansMatchFilter;

  /// No description provided for @clearFilters.
  ///
  /// In en, this message translates to:
  /// **'Clear filters'**
  String get clearFilters;

  /// No description provided for @searchPlans.
  ///
  /// In en, this message translates to:
  /// **'Search plans'**
  String get searchPlans;

  /// No description provided for @filterAll.
  ///
  /// In en, this message translates to:
  /// **'All'**
  String get filterAll;

  /// No description provided for @filterHourly.
  ///
  /// In en, this message translates to:
  /// **'Hourly'**
  String get filterHourly;

  /// No description provided for @filterDailyPlus.
  ///
  /// In en, this message translates to:
  /// **'Daily+'**
  String get filterDailyPlus;

  /// No description provided for @signInToViewAccount.
  ///
  /// In en, this message translates to:
  /// **'Sign in to view your account.'**
  String get signInToViewAccount;

  /// No description provided for @satevaUser.
  ///
  /// In en, this message translates to:
  /// **'Sateva user'**
  String get satevaUser;

  /// No description provided for @profile.
  ///
  /// In en, this message translates to:
  /// **'PROFILE'**
  String get profile;

  /// No description provided for @name.
  ///
  /// In en, this message translates to:
  /// **'Name'**
  String get name;

  /// No description provided for @addYourName.
  ///
  /// In en, this message translates to:
  /// **'Add your name'**
  String get addYourName;

  /// No description provided for @addYourEmail.
  ///
  /// In en, this message translates to:
  /// **'Add your email'**
  String get addYourEmail;

  /// No description provided for @support.
  ///
  /// In en, this message translates to:
  /// **'SUPPORT'**
  String get support;

  /// No description provided for @help.
  ///
  /// In en, this message translates to:
  /// **'Help'**
  String get help;

  /// No description provided for @termsAndPrivacy.
  ///
  /// In en, this message translates to:
  /// **'Terms & privacy'**
  String get termsAndPrivacy;

  /// No description provided for @aboutSateva.
  ///
  /// In en, this message translates to:
  /// **'About Sateva'**
  String get aboutSateva;

  /// No description provided for @darkMode.
  ///
  /// In en, this message translates to:
  /// **'Dark mode'**
  String get darkMode;

  /// No description provided for @view.
  ///
  /// In en, this message translates to:
  /// **'View'**
  String get view;

  /// No description provided for @cancel.
  ///
  /// In en, this message translates to:
  /// **'Cancel'**
  String get cancel;

  /// No description provided for @save.
  ///
  /// In en, this message translates to:
  /// **'Save'**
  String get save;

  /// No description provided for @signOutQuestion.
  ///
  /// In en, this message translates to:
  /// **'Sign out?'**
  String get signOutQuestion;

  /// No description provided for @signOutWarning.
  ///
  /// In en, this message translates to:
  /// **'You\'ll need your phone and PIN to sign back in.'**
  String get signOutWarning;

  /// No description provided for @supportText.
  ///
  /// In en, this message translates to:
  /// **'Support: support@sateva.app'**
  String get supportText;

  /// No description provided for @vpnDialogTitle.
  ///
  /// In en, this message translates to:
  /// **'\"Sateva\" Would Like to Add VPN Configurations'**
  String get vpnDialogTitle;

  /// No description provided for @vpnDialogContent.
  ///
  /// In en, this message translates to:
  /// **'All network activity on this device may be filtered or monitored when using VPN.'**
  String get vpnDialogContent;

  /// No description provided for @dontAllow.
  ///
  /// In en, this message translates to:
  /// **'Don\'t Allow'**
  String get dontAllow;

  /// No description provided for @allow.
  ///
  /// In en, this message translates to:
  /// **'Allow'**
  String get allow;

  /// No description provided for @voucherNotCreated.
  ///
  /// In en, this message translates to:
  /// **'Voucher was not created.'**
  String get voucherNotCreated;

  /// No description provided for @vpnPermissionDenied.
  ///
  /// In en, this message translates to:
  /// **'VPN permission denied.'**
  String get vpnPermissionDenied;

  /// No description provided for @tunnelConfigMissing.
  ///
  /// In en, this message translates to:
  /// **'Tunnel configuration is missing.'**
  String get tunnelConfigMissing;

  /// No description provided for @stepFailed.
  ///
  /// In en, this message translates to:
  /// **'Step failed'**
  String get stepFailed;

  /// No description provided for @setupInterrupted.
  ///
  /// In en, this message translates to:
  /// **'Something interrupted setup.'**
  String get setupInterrupted;

  /// No description provided for @stepPaymentConfirmed.
  ///
  /// In en, this message translates to:
  /// **'Payment confirmed'**
  String get stepPaymentConfirmed;

  /// No description provided for @stepVoucherCreated.
  ///
  /// In en, this message translates to:
  /// **'Voucher created'**
  String get stepVoucherCreated;

  /// No description provided for @stepConfiguringTunnel.
  ///
  /// In en, this message translates to:
  /// **'Configuring tunnel'**
  String get stepConfiguringTunnel;

  /// No description provided for @stepActivatingPlan.
  ///
  /// In en, this message translates to:
  /// **'Activating plan'**
  String get stepActivatingPlan;

  /// No description provided for @stepConnecting.
  ///
  /// In en, this message translates to:
  /// **'Connecting'**
  String get stepConnecting;

  /// No description provided for @setupPaused.
  ///
  /// In en, this message translates to:
  /// **'Setup paused'**
  String get setupPaused;

  /// No description provided for @youAreOnline.
  ///
  /// In en, this message translates to:
  /// **'You\'re online'**
  String get youAreOnline;

  /// No description provided for @gettingInternetReady.
  ///
  /// In en, this message translates to:
  /// **'Hang tight — getting your internet ready.'**
  String get gettingInternetReady;

  /// No description provided for @tapRetryToContinue.
  ///
  /// In en, this message translates to:
  /// **'Tap retry to continue where we stopped.'**
  String get tapRetryToContinue;

  /// No description provided for @retry.
  ///
  /// In en, this message translates to:
  /// **'Retry'**
  String get retry;

  /// No description provided for @stepCreatingAccount.
  ///
  /// In en, this message translates to:
  /// **'Creating account'**
  String get stepCreatingAccount;

  /// No description provided for @stepSigningIn.
  ///
  /// In en, this message translates to:
  /// **'Signing in'**
  String get stepSigningIn;

  /// No description provided for @user.
  ///
  /// In en, this message translates to:
  /// **'User'**
  String get user;

  /// No description provided for @somethingWentWrong.
  ///
  /// In en, this message translates to:
  /// **'Something went wrong. Please try again.'**
  String get somethingWentWrong;

  /// No description provided for @buyDataTapConnect.
  ///
  /// In en, this message translates to:
  /// **'Buy data, tap connect'**
  String get buyDataTapConnect;

  /// No description provided for @stepXOfY.
  ///
  /// In en, this message translates to:
  /// **'Step {current} of {total}'**
  String stepXOfY(int current, int total);

  /// No description provided for @continueButton.
  ///
  /// In en, this message translates to:
  /// **'Continue'**
  String get continueButton;

  /// No description provided for @start.
  ///
  /// In en, this message translates to:
  /// **'Start'**
  String get start;

  /// No description provided for @requesting.
  ///
  /// In en, this message translates to:
  /// **'Requesting…'**
  String get requesting;

  /// No description provided for @allowed.
  ///
  /// In en, this message translates to:
  /// **'Allowed'**
  String get allowed;

  /// No description provided for @allowVpn.
  ///
  /// In en, this message translates to:
  /// **'Allow VPN'**
  String get allowVpn;

  /// No description provided for @locationPermissionDesc.
  ///
  /// In en, this message translates to:
  /// **'Sateva needs your location to find the fastest servers near you.'**
  String get locationPermissionDesc;

  /// No description provided for @vpnPermissionDesc.
  ///
  /// In en, this message translates to:
  /// **'Sateva uses a secure VPN tunnel to protect your traffic.'**
  String get vpnPermissionDesc;

  /// No description provided for @yourDetails.
  ///
  /// In en, this message translates to:
  /// **'Your details'**
  String get yourDetails;

  /// No description provided for @createYourAccount.
  ///
  /// In en, this message translates to:
  /// **'Create your account to continue'**
  String get createYourAccount;

  /// No description provided for @review.
  ///
  /// In en, this message translates to:
  /// **'Review'**
  String get review;

  /// No description provided for @confirmAndStart.
  ///
  /// In en, this message translates to:
  /// **'Confirm and start your connection'**
  String get confirmAndStart;

  /// No description provided for @reviewPlan.
  ///
  /// In en, this message translates to:
  /// **'Plan'**
  String get reviewPlan;

  /// No description provided for @reviewName.
  ///
  /// In en, this message translates to:
  /// **'Name'**
  String get reviewName;

  /// No description provided for @reviewAccount.
  ///
  /// In en, this message translates to:
  /// **'Account'**
  String get reviewAccount;

  /// No description provided for @reviewLocation.
  ///
  /// In en, this message translates to:
  /// **'Location'**
  String get reviewLocation;

  /// No description provided for @reviewVpn.
  ///
  /// In en, this message translates to:
  /// **'VPN'**
  String get reviewVpn;

  /// No description provided for @reviewFooter.
  ///
  /// In en, this message translates to:
  /// **'Tapping Start creates your account, signs you in and activates the plan.'**
  String get reviewFooter;

  /// No description provided for @stepStartingPayment.
  ///
  /// In en, this message translates to:
  /// **'Starting payment'**
  String get stepStartingPayment;

  /// No description provided for @stepRedirectingToPaypal.
  ///
  /// In en, this message translates to:
  /// **'Redirecting to PayPal'**
  String get stepRedirectingToPaypal;

  /// No description provided for @dontHaveAccount.
  ///
  /// In en, this message translates to:
  /// **'Don\'t have an account? Sign up'**
  String get dontHaveAccount;

  /// No description provided for @loginToContinue.
  ///
  /// In en, this message translates to:
  /// **'Log in to continue'**
  String get loginToContinue;

  /// No description provided for @enterCredentials.
  ///
  /// In en, this message translates to:
  /// **'Enter your phone number and password to continue'**
  String get enterCredentials;

  /// No description provided for @resumeSetup.
  ///
  /// In en, this message translates to:
  /// **'Resume Setup'**
  String get resumeSetup;

  /// No description provided for @resumeSetupDesc.
  ///
  /// In en, this message translates to:
  /// **'You have a pending plan setup. Continue to get online.'**
  String get resumeSetupDesc;

  /// No description provided for @dataBalance.
  ///
  /// In en, this message translates to:
  /// **'Data balanced'**
  String get dataBalance;

  /// No description provided for @gdprCompliance.
  ///
  /// In en, this message translates to:
  /// **'GDPR Compliance'**
  String get gdprCompliance;

  /// No description provided for @gdprAgree.
  ///
  /// In en, this message translates to:
  /// **'GDPR Compliance terms'**
  String get gdprAgree;

  /// No description provided for @gdprDialogTitle.
  ///
  /// In en, this message translates to:
  /// **'GDPR Compliance'**
  String get gdprDialogTitle;

  /// No description provided for @gdprDialogBody.
  ///
  /// In en, this message translates to:
  /// **'Please read and agree to our GDPR compliance terms to proceed with registration:'**
  String get gdprDialogBody;

  /// No description provided for @gdprDataCollectionTitle.
  ///
  /// In en, this message translates to:
  /// **'1. Data Collection'**
  String get gdprDataCollectionTitle;

  /// No description provided for @gdprDataCollectionBody.
  ///
  /// In en, this message translates to:
  /// **'We collect your IP address, phone number, email address, device model, and connection logs to provision secure VPN tunnels.'**
  String get gdprDataCollectionBody;

  /// No description provided for @gdprPurposeTitle.
  ///
  /// In en, this message translates to:
  /// **'2. Purpose of Processing'**
  String get gdprPurposeTitle;

  /// No description provided for @gdprPurposeBody.
  ///
  /// In en, this message translates to:
  /// **'The collected data is processed exclusively for routing VPN traffic, managing sessions, and handling PayPal payments.'**
  String get gdprPurposeBody;

  /// No description provided for @gdprRetentionTitle.
  ///
  /// In en, this message translates to:
  /// **'3. Data Retention'**
  String get gdprRetentionTitle;

  /// No description provided for @gdprRetentionBody.
  ///
  /// In en, this message translates to:
  /// **'We store minimal connection metadata for up to 6 months to ensure network security and comply with legal requirements.'**
  String get gdprRetentionBody;

  /// No description provided for @gdprRightsTitle.
  ///
  /// In en, this message translates to:
  /// **'4. Your Rights'**
  String get gdprRightsTitle;

  /// No description provided for @gdprRightsBody.
  ///
  /// In en, this message translates to:
  /// **'Under GDPR, you retain the right to access your personal data, request correction or deletion, withdraw consent, or restrict processing by contacting support@sateva.app.'**
  String get gdprRightsBody;

  /// No description provided for @agree.
  ///
  /// In en, this message translates to:
  /// **'Agree'**
  String get agree;

  /// No description provided for @close.
  ///
  /// In en, this message translates to:
  /// **'Close'**
  String get close;
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) => <String>[
    'ar',
    'de',
    'en',
    'es',
    'fr',
    'it',
    'pt',
  ].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'ar':
      return AppLocalizationsAr();
    case 'de':
      return AppLocalizationsDe();
    case 'en':
      return AppLocalizationsEn();
    case 'es':
      return AppLocalizationsEs();
    case 'fr':
      return AppLocalizationsFr();
    case 'it':
      return AppLocalizationsIt();
    case 'pt':
      return AppLocalizationsPt();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
