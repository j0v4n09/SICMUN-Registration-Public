export type Locale = "en" | "es";

export const LOCALES: Locale[] = ["en", "es"];

const en = {
  // Nav / chrome
  "nav.home": "Home",
  "nav.register": "Register",
  "nav.pricing": "Pricing",
  "nav.contact": "Contact",
  "nav.signIn": "Sign in",
  "nav.signOut": "Sign out",
  "nav.dashboard": "Dashboard",
  "nav.admin": "Admin",
  "nav.sponsor": "Sponsor",
  "nav.account": "Account",
  "nav.language": "Español",
  "nav.languageEn": "English",
  "nav.toggleTheme": "Toggle theme",
  "nav.toggleMenu": "Toggle menu",
  "nav.backHome": "← Back to home",

  // Hero
  "hero.eyebrow": "SICMUN IX registration ·",
  "hero.title": "Registration portal",
  "hero.body":
    "Start by choosing independent or school. School advisors enter every delegate themselves and pay as one delegation. Schools with both grade bands should register twice.",
  "hero.goDashboard": "Go to dashboard",
  "hero.continue": "Continue registration",
  "hero.choose": "Choose how to register",
  "hero.morphIndependent": "Independent",
  "hero.morphSchool": "School",

  // Footer
  "footer.blurb":
    "SICMUN IX registration portal for independent delegates and school sponsors.",
  "footer.region": "Texas",
  "footer.registration": "Registration",
  "footer.resources": "Resources",
  "footer.legal": "Legal",
  "footer.start": "Start registration",
  "footer.independent": "Independent Delegate",
  "footer.school": "School Delegation",
  "footer.signIn": "Sign In",
  "footer.pricing": "Pricing",
  "footer.contact": "Contact",
  "footer.privacy": "Privacy Policy",
  "footer.terms": "Terms of Service",
  "footer.conduct": "Code of Conduct",
  "footer.mediaConsent": "Media Consent",
  "footer.handbook": "Delegate Handbook",
  "footer.handbookComingSoon": "Coming soon",
  "footer.handbookComingSoonBody":
    "The delegate handbook isn’t ready yet. Check back soon.",
  "footer.privacyComingSoon": "Coming soon",
  "footer.privacyComingSoonBody":
    "The privacy policy isn’t ready yet. Check back soon.",
  "footer.conductComingSoon": "Coming soon",
  "footer.conductComingSoonBody":
    "The code of conduct isn’t ready yet. Check back soon.",
  "footer.close": "Close",
  "footer.rights": "All rights reserved.",

  // Hub
  "hub.step1": "Step 1",
  "hub.howTitle": "How are you registering?",
  "hub.howBody":
    "Independent students register themselves. School advisors enter the full delegation.",
  "hub.independent": "Independent",
  "hub.independentBody":
    "Register yourself, add chaperones if needed, rank committees, and pay online.",
  "hub.school": "With a school",
  "hub.schoolBody":
    "For advisors and sponsors only. Submit delegate counts and experience levels, then pay for the school as one delegation.",
  "hub.continue": "Continue",
  "hub.back": "Back",
  "hub.step2Independent": "Step 2 · Independent",
  "hub.step2School": "Step 2 · School",
  "hub.whichTitle": "Which conference?",
  "hub.whichBody":
    "SICMUN (HS) is grades 9–12. SICMUN (MS) is grades 6–8. College is for undergraduate delegates.",
  "hub.grades": "Grades {grades}",
  "hub.perDelegate": "/ delegate",
  "hub.perSponsor": "per each sponsor",
  "hub.exampleIndependent": "Independent registration:",
  "hub.exampleSchool": "Example (10 delegates + 1 sponsor):",
  "hub.ctaIndependent": "Continue as independent",
  "hub.ctaSchool": "Continue as school advisor",
  "hub.pricingEyebrow": "Reference",
  "hub.pricingTitle": "Windows and pricing",
  "hub.pricingClickHint":
    "Click a deadline card to view pricing for that window.",
  "hub.pricingPayDateNote":
    "Pricing is determined by when you pay — not when you register.",
  "hub.pricingActiveNow": "Active now",
  "hub.feesTitle": "Fees",
  "hub.feesPriorityBanner":
    "Discounted fees for Priority Registration ONLY",
  "hub.feesNote":
    "Same rates for SICMUN (MS), SICMUN (HS), and SICMUN (College). Your charged rate follows the deadline window on the day payment is received (card) or your check is sent.",
  "hub.feeIndependent": "Independent delegate (chaperone included)",
  "hub.feeSchoolDelegate": "Delegate with school (each)",
  "hub.feeSchool": "School fee (only once)",
  "hub.feeFaculty": "Sponsor (each)",
  "hub.earlyNote":
    "We encourage schools to register early, as committee spaces may be limited.",
  "hub.feeIndependentNote": "Includes one chaperone — rate depends on when you pay",
  "hub.schoolPriceNote":
    "Delegate + sponsor + school fee — rate depends on when you pay",

  // Windows
  "window.priority.label": "Priority registration",
  "window.priority.note":
    "Discounted fees if payment is received or check is sent by October 11",
  "window.standard.label": "Standard registration",
  "window.standard.note": "Standard pricing while seats remain",
  "window.late.label": "Late registration",
  "window.late.note":
    "Limited seats; assignment flexibility may be reduced",

  // Conferences
  "conf.junior.desc":
    "Middle school conference for grades 6–8. Procedure-friendly committees with stronger coaching support.",
  "conf.hs.desc":
    "High school conference for grades 9–12. Advanced debate across General Assembly, crisis, and specialized bodies.",
  "conf.college.desc":
    "College / university conference for undergraduate delegates.",

  // Contact
  "contact.eyebrow": "Contact",
  "contact.body":
    "Questions about registration, check payment, or the W-9? We do not accept cash.",

  // Auth
  "auth.welcomeBack": "Welcome back",
  "auth.signInSubtitle": "Sign in to your SICMUN account",
  "auth.continueAdvisor": "Continue as a school advisor",
  "auth.continueAdvisorBody":
    "After you sign in, you'll create the school delegation.",
  "auth.email": "Email",
  "auth.password": "Password",
  "auth.signingIn": "Signing in...",
  "auth.signIn": "Sign In",
  "auth.noAccount": "Don't have an account?",
  "auth.createOne": "Create one",
  "auth.schoolAdvisor": "School advisor?",
  "auth.signInDelegation": "Sign in to register a delegation",
  "auth.createTitle": "Create your account",
  "auth.createSubtitle": "Register for SICMUN IX",
  "auth.registeringSchool": "Registering a school?",
  "auth.registeringSchoolBody":
    "Create this advisor account first. After you verify your email and sign in, choose With a school on the registration page to set up the delegation.",
  "auth.seePaths": "See school vs independent →",
  "auth.firstName": "First Name",
  "auth.lastName": "Last Name",
  "auth.passwordHint":
    "At least 8 characters with one uppercase letter and one number.",
  "auth.confirmPassword": "Confirm password",
  "auth.creating": "Creating account...",
  "auth.createAccount": "Create Account",
  "auth.haveAccount": "Already have an account?",
  "auth.verifyTitle": "Check your email",
  "auth.verifyBody":
    "We sent a verification link to your email address. Click the link to activate your account, then choose independent or With a school on the registration page.",
  "auth.verifySpam": "Didn't receive the email? Check your spam folder or contact",
  "auth.backSignIn": "Back to Sign In",
  "auth.imAdvisor": "I'm a school advisor",

  // Shared form
  "form.dietary": "Dietary preferences",
  "form.dietaryPlaceholder": "Select dietary preferences",
  "form.dietaryOther": "Please specify",
  "form.dietaryDisclaimer":
    "These are preferences for planning meals — we cannot guarantee every request can be met.",
  "form.committeePrefsDisclaimer":
    "Committee preferences and spots are not guaranteed. Final assignments are made by SICMUN staff. Press Corps is for journalists; ICJ is for mock trial / law.",
  "form.payBeforeAssignments":
    "Committee and country assignments are sent after December 15, and only if registration is paid. Paying earlier does not release assignments sooner.",
  "form.rosterSpreadsheetNote":
    "You do not need to enter student names now. SICMUN will reach out with a spreadsheet for delegate details later.",
  "form.openToOnline": "Open to online / hybrid committees",
  "form.school": "School",
  "form.schoolPlaceholder": "Select your school",
  "form.schoolOther": "Enter school name",
  "form.other": "Other",
  "form.committeePrefs": "Committee preferences",
  "form.firstName": "First name",
  "form.lastName": "Last name",
  "form.preferredName": "Preferred name",
  "form.preferredLanguage": "Language preference",
  "form.languageEnglish": "English",
  "form.languageSpanish": "Spanish",
  "form.phone": "Phone",
  "form.grade": "Grade",
  "form.selectGrade": "Select grade",
  "form.country": "Country",
  "form.experience": "Experience",
  "form.emergencyName": "Emergency contact",
  "form.emergencyPhone": "Emergency phone",
  "form.guardianName": "Guardian name",
  "form.guardianPhone": "Guardian phone",
  "form.guardianEmail": "Guardian email",
  "form.guardianRequiredTitle": "Parent / guardian contact (required)",
  "form.guardianOptionalTitle": "Guardian contact (optional)",
  "form.msParentalNotice":
    "Middle school independent registrations require parent or guardian approval before we collect the student’s information online (U.S. children’s privacy rules).",
  "form.parentalConsent":
    "I am the parent or legal guardian of this student (or I am registering with their parent/guardian present). I have read the Privacy Notice and consent to Example Organizer LLC collecting this student’s registration information.",
  "form.mediaConsentTitle": "Image and voice policy",
  "form.mediaConsentLink":
    "the Organizer Policy for the Use of Image and Voice of Minor Participants",
  "form.mediaPolicyAckIndependentBefore":
    "I acknowledge that I have read and understand the",
  "form.mediaPolicyAckIndependentAfter": ".",
  "form.mediaPolicyAckSchoolIntro":
    "Participating schools are responsible for obtaining and recording each parent or legal guardian’s decision and confirming to the Organizer, on or before the day of SICMUN, that their students are AUTHORIZED and/or if any, which students are NOT AUTHORIZED, in accordance with the purposes, conditions, and permitted uses described in the the Organizer Policy for the Use of Image and Voice of Minor Participants.",
  "form.mediaPolicyAckSchoolBefore":
    "I acknowledge that I have read and understand the",
  "form.mediaPolicyAckSchoolAfter":
    ". On behalf of my school, I agree to obtain and record each participating student’s parent/legal guardian decision and confirm each student’s authorization status to the Organizer on or before Day of Conference of SICMUN.",
  "form.accessibility": "Accessibility needs",
  "form.optional": "Optional",
  "form.continue": "Continue",
  "form.back": "Back",
  "form.submit": "Submit registration",
  "form.saving": "Saving...",
  "form.working": "Working…",
  "form.selected": "Selected",
  "form.payAmount": "Pay {amount}",

  "dietary.none": "None",
  "dietary.vegetarian": "Vegetarian",
  "dietary.vegan": "Vegan",
  "dietary.glutenFree": "Gluten-free",
  "dietary.nutAllergy": "Nut allergy",
  "dietary.dairyFree": "Dairy-free",
  "dietary.halal": "Halal",
  "dietary.kosher": "Kosher",
  "dietary.other": "Other",

  "exp.beginner": "Beginner",
  "exp.beginnerDesc": "First conference or limited debate experience",
  "exp.intermediate": "Intermediate",
  "exp.intermediateDesc": "A few conferences and comfortable with procedure",
  "exp.advanced": "Advanced",
  "exp.advancedDesc": "Multiple conferences, awards, or chair experience",

  "step.personal": "Personal",
  "step.personalDesc": "Who you are",
  "step.contacts": "Contacts",
  "step.contactsDesc": "Safety details",
  "step.committees": "Committees",
  "step.committeesDesc": "Preferences",
  "step.review": "Review",
  "step.reviewDesc": "Confirm & pay",

  "wizard.independentPath": "Independent path",
  "wizard.schoolPath": "School delegation",
  "wizard.title": "Complete your SICMUN registration",
  "wizard.body":
    "Choose SICMUN (MS), SICMUN (HS), or SICMUN (College), then finish personal details, committee preferences, and payment.",
  "wizard.reviewTitle": "Review & pay",
  "wizard.payCard": "Card",
  "wizard.payCardDesc": "Pay now with Stripe",
  "wizard.payCheck": "Check",
  "wizard.payCheckDesc": "Mail a check to our office",
  "wizard.conference": "Conference",
  "wizard.experience": "Experience",
  "wizard.paymentMethod": "Payment method",
  "wizard.stepOf": "Step {step} of {total}",
  "wizard.chaperoneIncluded":
    "One chaperone is included in the independent fee (rate depends on when you pay).",
  "wizard.oneChaperoneMax":
    "Independent delegates may bring at most one chaperone.",

  "ranker.yourRanking": "Your ranking",
  "ranker.available": "Available committees",
  "ranker.emptyRanked":
    "Optional — add committees below if a list is available. Spots are not guaranteed.",
  "ranker.emptyAvailable": "All open committees are in your ranking.",

  "schoolForm.eyebrow": "School delegation",
  "schoolForm.title": "Register your school",
  "schoolForm.body":
    "Submit school and advisor details, delegate counts, and experience levels.",
  "schoolForm.submit": "Submit school registration",
  "schoolForm.schoolName": "School name",
  "schoolForm.address": "Address",
  "schoolForm.city": "City",
  "schoolForm.state": "State",
  "schoolForm.zip": "ZIP code",
  "schoolForm.advisors": "Advisors (up to 5)",
  "schoolForm.contactEmail": "Contact email",
  "schoolForm.contactPhone": "Contact phone",
  "schoolForm.maxDelegates": "Number of delegates",
  "schoolForm.sponsorsAttending": "Sponsors attending",
  "schoolForm.additionalChaperones": "Sponsors attending",
  "schoolForm.additionalChaperoneContacts": "Sponsor contacts",
  "schoolForm.sponsorName": "Sponsor {n} name",
  "schoolForm.sponsorEmail": "Sponsor {n} email",
  "schoolForm.sponsorPhone": "Sponsor {n} phone",
  "schoolForm.sponsorNamesHint":
    "Enter the name, email, and phone of every sponsor who will attend.",
  "schoolForm.sponsorsMinHint":
    "Minimum 1, unless you have already paid your sponsor fee with another delegation.",
  "schoolForm.sponsorsCovered":
    "Same sponsor(s) as my other SICMUN delegation — do not charge the sponsor fee again",
  "schoolForm.sponsorsCoveredHint":
    "Use this if you already registered another conference (for example MS and HS) and the same sponsor fee was paid there.",
  "schoolForm.experienceOnly": "Tell us experience levels for your roster. Committee seats are assigned later by SICMUN.",
  "schoolForm.payment": "Payment method",
  "schoolForm.estimated": "Estimated total",

  "check.payByCheck": "Pay by check",
  "check.instructions":
    "Mail your check with the invoice. Do not send cash. Download the W-9 if your school needs it.",
  "check.w9": "Download W-9 (PDF)",

  "admin.dashboard": "Dashboard",
  "admin.delegates": "Delegates",
  "admin.schools": "Schools",
  "admin.committees": "Committees",
  "admin.assignments": "Assignments",
  "admin.payments": "Payments",
  "admin.invites": "Invites",
  "admin.checkIn": "Check-in",
  "admin.overview": "Overview",
  "admin.overviewBody":
    "Live conference operations across SICMUN Jr. and SICMUN HS.",
  "admin.notifyTitle": "Email notifications",
  "admin.notifyBody":
    "Opt in to get Resend alerts when someone registers independently, creates a school delegation, or is added to a school roster.",
  "admin.notifyLabel": "Email me about new registrations",
  "admin.notifyOn": "Alerts on — new registrations will email {email}.",
  "admin.notifyOff": "Alerts off — you will not get registration emails.",
  "admin.quickLinks": "Quick links",
  "admin.recent": "Recent registrations",
  "admin.noActivity": "No recent activity yet.",

  "sponsor.title": "Sponsor dashboard",
  "sponsor.nextStepsTitle": "Delegate details",
  "sponsor.nextStepsBody":
    "You do not need to enter student names here. SICMUN will reach out with a spreadsheet for delegate names and details later.",
  "sponsor.addStudent": "Add another student",
  "sponsor.addStudentBody":
    "Enter their full registration details, then add them to the roster.",
  "sponsor.addCta": "Add student to roster",
  "sponsor.addDelegatesTitle": "Add delegates",
  "sponsor.addDelegatesBody":
    "Add seats to this paid delegation. You are charged only the current delegate fee. The school fee and sponsor fee are not charged again.",
  "sponsor.addDelegatesConference": "Conference",
  "sponsor.addDelegatesCount": "Delegates to add",
  "sponsor.addDelegatesPrice": "{price} each · {total} due",
  "sponsor.addDelegatesExperience":
    "Beginner, intermediate, and advanced must add up to the number of delegates you are adding.",
  "sponsor.addDelegatesCard": "Card",
  "sponsor.addDelegatesCardHint": "Pay now with Stripe",
  "sponsor.addDelegatesCheck": "Check",
  "sponsor.addDelegatesCheckHint": "We email an invoice for these seats",
  "sponsor.addDelegatesPay": "Pay {total}",
  "sponsor.addDelegatesInvoice": "Email invoice for {total}",
  "sponsor.addDelegatesCheckSent":
    "Invoice sent. These seats are added when the check is received.",
  "sponsor.save": "Save",
  "sponsor.remove": "Remove",
  "common.loading": "Loading…",
  "common.error": "Something went wrong.",
} as const;

export type MessageKey = keyof typeof en;

/**
 * Spanish tone: user-friendly Latin American casual Spanish.
 * Use tú, keep it clear and warm, no slang, no formal/usted register.
 */
const es: Record<MessageKey, string> = {
  "nav.home": "Inicio",
  "nav.register": "Registro",
  "nav.pricing": "Precios",
  "nav.contact": "Contacto",
  "nav.signIn": "Entrar",
  "nav.signOut": "Salir",
  "nav.dashboard": "Mi panel",
  "nav.admin": "Admin",
  "nav.sponsor": "Asesor",
  "nav.account": "Cuenta",
  "nav.language": "Español",
  "nav.languageEn": "English",
  "nav.toggleTheme": "Cambiar tema",
  "nav.toggleMenu": "Abrir menú",
  "nav.backHome": "← Volver al inicio",

  "hero.eyebrow": "Registro SICMUN IX ·",
  "hero.title": "Portal de registro",
  "hero.body":
    "Empieza eligiendo si vas por tu cuenta o con tu escuela. Si eres asesor, tú llenas los datos de cada delegado y pagan juntos como una sola delegación. Si tu escuela tiene Jr. y HS, regístrense dos veces.",
  "hero.goDashboard": "Ir a mi panel",
  "hero.continue": "Seguir con el registro",
  "hero.choose": "Elige cómo registrarte",
  "hero.morphIndependent": "Independiente",
  "hero.morphSchool": "Escuela",

  "footer.blurb":
    "Portal de registro SICMUN IX para delegados independientes y asesores de escuela.",
  "footer.region": "Texas",
  "footer.registration": "Registro",
  "footer.resources": "Recursos",
  "footer.legal": "Legal",
  "footer.start": "Empezar registro",
  "footer.independent": "Delegado independiente",
  "footer.school": "Delegación escolar",
  "footer.signIn": "Entrar",
  "footer.pricing": "Precios",
  "footer.contact": "Contacto",
  "footer.privacy": "Política de privacidad",
  "footer.terms": "Términos del servicio",
  "footer.conduct": "Código de conducta",
  "footer.mediaConsent": "Consentimiento de medios",
  "footer.handbook": "Manual del delegado",
  "footer.handbookComingSoon": "Próximamente",
  "footer.handbookComingSoonBody":
    "El manual del delegado todavía no está listo. Vuelve a revisar pronto.",
  "footer.privacyComingSoon": "Próximamente",
  "footer.privacyComingSoonBody":
    "La política de privacidad todavía no está lista. Vuelve a revisar pronto.",
  "footer.conductComingSoon": "Próximamente",
  "footer.conductComingSoonBody":
    "El código de conducta todavía no está listo. Vuelve a revisar pronto.",
  "footer.close": "Cerrar",
  "footer.rights": "Todos los derechos reservados.",

  "hub.step1": "Paso 1",
  "hub.howTitle": "¿Cómo te quieres registrar?",
  "hub.howBody":
    "Los estudiantes independientes se registran solos. Los asesores de escuela registran la delegación completa.",
  "hub.independent": "Independiente",
  "hub.independentBody":
    "Regístrate, agrega acompañantes si necesitas, ordena tus comités y paga en línea.",
  "hub.school": "Con una escuela",
  "hub.schoolBody":
    "Solo para asesores. Envían números de delegados y niveles de experiencia, y pagan por la escuela como una sola delegación.",
  "hub.continue": "Continuar",
  "hub.back": "Atrás",
  "hub.step2Independent": "Paso 2 · Independiente",
  "hub.step2School": "Paso 2 · Escuela",
  "hub.whichTitle": "¿Qué conferencia?",
  "hub.whichBody": "SICMUN (HS) es grados 9–12. SICMUN (MS) es grados 6–8. College es para universitarios.",
  "hub.grades": "Grados {grades}",
  "hub.perDelegate": "/ delegado",
  "hub.perSponsor": "por cada sponsor",
  "hub.exampleIndependent": "Registro independiente:",
  "hub.exampleSchool": "Ejemplo (10 delegados + 1 sponsor):",
  "hub.ctaIndependent": "Seguir como independiente",
  "hub.ctaSchool": "Seguir como asesor de escuela",
  "hub.pricingEyebrow": "Referencia",
  "hub.pricingTitle": "Fechas y precios",
  "hub.pricingClickHint":
    "Haz clic en una tarjeta de plazo para ver los precios de esa ventana.",
  "hub.pricingPayDateNote":
    "El precio se determina por cuándo pagas — no por cuándo te registras.",
  "hub.pricingActiveNow": "Vigente ahora",
  "hub.feesTitle": "Costos",
  "hub.feesPriorityBanner":
    "Tarifas con descuento SOLO para registro prioritario",
  "hub.feesNote":
    "Los mismos precios para SICMUN (MS), SICMUN (HS) y SICMUN (College). La tarifa cobrada sigue la ventana del día en que se recibe el pago (tarjeta) o se envía el cheque.",
  "hub.feeIndependent": "Delegado independiente (incluye acompañante)",
  "hub.feeSchoolDelegate": "Delegado con escuela (cada uno)",
  "hub.feeSchool": "Cuota de escuela (solo una vez)",
  "hub.feeFaculty": "Sponsor (cada uno)",
  "hub.earlyNote": "Te recomendamos registrar a tu escuela pronto: los espacios de comité pueden ser limitados.",
  "hub.feeIndependentNote": "Incluye un acompañante — la tarifa depende de cuándo pagues",
  "hub.schoolPriceNote":
    "Delegado + sponsor + cuota escolar — la tarifa depende de cuándo pagues",

  "window.priority.label": "Registro prioritario",
  "window.priority.note":
    "Tarifas con descuento si el pago se recibe o el cheque se envía antes del 11 de octubre",
  "window.standard.label": "Registro estándar",
  "window.standard.note": "Precio estándar mientras haya lugares",
  "window.late.label": "Registro tardío",
  "window.late.note":
    "Quedan pocos lugares; puede haber menos flexibilidad al asignar",

  "conf.junior.desc":
    "Conferencia para grados 6–8. Comités más accesibles y con más apoyo.",
  "conf.hs.desc":
    "Conferencia para grados 9–12. Debate más avanzado en Asamblea General, crisis y comités especiales.",
  "conf.college.desc":
    "Conferencia universitaria para delegados de pregrado.",

  "contact.eyebrow": "Contacto",
  "contact.body":
    "¿Dudas sobre el registro, el pago con cheque o el W-9? No aceptamos efectivo.",

  "auth.welcomeBack": "Qué bueno verte de nuevo",
  "auth.signInSubtitle": "Entra a tu cuenta de SICMUN",
  "auth.continueAdvisor": "Seguir como asesor de escuela",
  "auth.continueAdvisorBody":
    "Cuando entres, vas a crear la delegación de tu escuela.",
  "auth.email": "Correo",
  "auth.password": "Contraseña",
  "auth.signingIn": "Entrando...",
  "auth.signIn": "Entrar",
  "auth.noAccount": "¿No tienes cuenta?",
  "auth.createOne": "Crea una",
  "auth.schoolAdvisor": "¿Eres asesor de escuela?",
  "auth.signInDelegation": "Entra para registrar una delegación",
  "auth.createTitle": "Crea tu cuenta",
  "auth.createSubtitle": "Regístrate en SICMUN IX",
  "auth.registeringSchool": "¿Vas a registrar una escuela?",
  "auth.registeringSchoolBody":
    "Primero crea esta cuenta de asesor. Cuando verifiques tu correo y entres, elige Con una escuela en la página de registro para armar la delegación.",
  "auth.seePaths": "Ver escuela vs independiente →",
  "auth.firstName": "Nombre",
  "auth.lastName": "Apellido",
  "auth.passwordHint":
    "Mínimo 8 caracteres, con una mayúscula y un número.",
  "auth.confirmPassword": "Confirma la contraseña",
  "auth.creating": "Creando tu cuenta...",
  "auth.createAccount": "Crear cuenta",
  "auth.haveAccount": "¿Ya tienes cuenta?",
  "auth.verifyTitle": "Revisa tu correo",
  "auth.verifyBody":
    "Te enviamos un enlace para verificar tu correo. Ábrelo para activar tu cuenta y luego elige independiente o Con una escuela en la página de registro.",
  "auth.verifySpam":
    "¿No te llegó el correo? Revisa spam o escríbenos a",
  "auth.backSignIn": "Volver a entrar",
  "auth.imAdvisor": "Soy asesor de escuela",

  "form.dietary": "Preferencias de comida",
  "form.dietaryPlaceholder": "Elige tus preferencias de comida",
  "form.dietaryOther": "Cuéntanos cuáles",
  "form.dietaryDisclaimer": "Son preferencias para planear las comidas — no podemos garantizar cada solicitud.",
  "form.committeePrefsDisclaimer":
    "Las preferencias de comité y los lugares no están garantizados. SICMUN asigna los lugares finales. Press Corps es para periodistas; ICJ es para mock trial / derecho.",
  "form.payBeforeAssignments":
    "Las asignaciones de comité y país se envían después del 15 de diciembre, y solo si el registro está pagado. Pagar antes no adelanta las asignaciones.",
  "form.rosterSpreadsheetNote":
    "No necesitas cargar nombres de estudiantes ahora. SICMUN te mandará una hoja de cálculo más adelante.",
  "form.openToOnline": "Abierto a comités en línea / híbridos",
  "form.school": "Escuela",
  "form.schoolPlaceholder": "Elige tu escuela",
  "form.schoolOther": "Escribe el nombre de la escuela",
  "form.other": "Otro",
  "form.committeePrefs": "Preferencias de comité",
  "form.firstName": "Nombre",
  "form.lastName": "Apellido",
  "form.preferredName": "Nombre preferido",
  "form.preferredLanguage": "Preferencia de idioma",
  "form.languageEnglish": "Inglés",
  "form.languageSpanish": "Español",
  "form.phone": "Teléfono",
  "form.grade": "Grado",
  "form.selectGrade": "Elige el grado",
  "form.country": "País",
  "form.experience": "Experiencia",
  "form.emergencyName": "Contacto de emergencia",
  "form.emergencyPhone": "Teléfono de emergencia",
  "form.guardianName": "Nombre del tutor",
  "form.guardianPhone": "Teléfono del tutor",
  "form.guardianEmail": "Correo del tutor",
  "form.guardianRequiredTitle": "Contacto del padre / tutor (obligatorio)",
  "form.guardianOptionalTitle": "Contacto del tutor (opcional)",
  "form.msParentalNotice":
    "Los registros independientes de secundaria (MS) requieren la aprobación de un padre o tutor antes de que recopilemos la información del estudiante en línea (normas de privacidad infantil de EE. UU.).",
  "form.parentalConsent":
    "Soy el padre o tutor legal de este estudiante (o estoy registrando con su padre/tutor presente). He leído el Aviso de Privacidad y autorizo a Example Organizer LLC a recopilar la información de registro de este estudiante.",
  "form.mediaConsentTitle": "Política de imagen y voz",
  "form.mediaConsentLink":
    "Política de the Organizer sobre el uso de imagen y voz de participantes menores",
  "form.mediaPolicyAckIndependentBefore":
    "Reconozco que he leído y entiendo la",
  "form.mediaPolicyAckIndependentAfter": ".",
  "form.mediaPolicyAckSchoolIntro":
    "Las escuelas participantes son responsables de obtener y registrar la decisión de cada padre o tutor legal y de confirmar a the Organizer, el día de SICMUN o antes, qué estudiantes están AUTORIZADOS y, si aplica, cuáles NO ESTÁN AUTORIZADOS, conforme a los fines, condiciones y usos permitidos descritos en la Política de the Organizer sobre el uso de imagen y voz de participantes menores.",
  "form.mediaPolicyAckSchoolBefore":
    "Reconozco que he leído y entiendo la",
  "form.mediaPolicyAckSchoolAfter":
    ". En nombre de mi escuela, acepto obtener y registrar la decisión del padre/tutor legal de cada estudiante participante y confirmar a the Organizer el estado de autorización de cada estudiante el Día de Conferencia de SICMUN o antes.",
  "form.accessibility": "Necesidades de accesibilidad",
  "form.optional": "Opcional",
  "form.continue": "Continuar",
  "form.back": "Atrás",
  "form.submit": "Enviar registro",
  "form.saving": "Guardando...",
  "form.working": "Un momento…",
  "form.selected": "Elegido",
  "form.payAmount": "Pagar {amount}",

  "dietary.none": "Ninguna",
  "dietary.vegetarian": "Vegetariano",
  "dietary.vegan": "Vegano",
  "dietary.glutenFree": "Sin gluten",
  "dietary.nutAllergy": "Alergia a nueces",
  "dietary.dairyFree": "Sin lácteos",
  "dietary.halal": "Halal",
  "dietary.kosher": "Kosher",
  "dietary.other": "Otro",

  "exp.beginner": "Principiante",
  "exp.beginnerDesc": "Primera conferencia o poca experiencia en debate",
  "exp.intermediate": "Intermedio",
  "exp.intermediateDesc": "Algunas conferencias y te manejas bien con el procedimiento",
  "exp.advanced": "Avanzado",
  "exp.advancedDesc": "Varias conferencias, premios o experiencia como chair",

  "step.personal": "Personal",
  "step.personalDesc": "Quién eres",
  "step.contacts": "Contactos",
  "step.contactsDesc": "Datos de seguridad",
  "step.committees": "Comités",
  "step.committeesDesc": "Preferencias",
  "step.review": "Revisión",
  "step.reviewDesc": "Confirmar y pagar",

  "wizard.independentPath": "Camino independiente",
  "wizard.schoolPath": "Delegación escolar",
  "wizard.title": "Completa tu registro de SICMUN",
  "wizard.body":
    "Elige SICMUN Jr. o SICMUN HS, y luego llena tus datos, tus comités preferidos y el pago.",
  "wizard.reviewTitle": "Revisar y pagar",
  "wizard.payCard": "Tarjeta",
  "wizard.payCardDesc": "Paga ahora con Stripe",
  "wizard.payCheck": "Cheque",
  "wizard.payCheckDesc": "Manda un cheque a nuestra oficina",
  "wizard.conference": "Conferencia",
  "wizard.experience": "Experiencia",
  "wizard.paymentMethod": "Forma de pago",
  "wizard.stepOf": "Paso {step} de {total}",
  "wizard.chaperoneIncluded":
    "Un acompañante está incluido en la cuota independiente (la tarifa depende de cuándo pagues).",
  "wizard.oneChaperoneMax":
    "Los independientes pueden traer máximo un acompañante.",

  "ranker.yourRanking": "Tu orden",
  "ranker.available": "Comités disponibles",
  "ranker.emptyRanked":
    "Opcional — agrega comités abajo si hay lista. Los lugares no están garantizados.",
  "ranker.emptyAvailable": "Ya pusiste todos los comités abiertos en tu lista.",

  "schoolForm.eyebrow": "Delegación escolar",
  "schoolForm.title": "Registra tu escuela",
  "schoolForm.body":
    "Envía datos de la escuela y del asesor, el número de delegados y los niveles de experiencia.",
  "schoolForm.submit": "Enviar registro de escuela",
  "schoolForm.schoolName": "Nombre de la escuela",
  "schoolForm.address": "Dirección",
  "schoolForm.city": "Ciudad",
  "schoolForm.state": "Estado",
  "schoolForm.zip": "Código postal",
  "schoolForm.advisors": "Asesores (hasta 5)",
  "schoolForm.contactEmail": "Correo de contacto",
  "schoolForm.contactPhone": "Teléfono de contacto",
  "schoolForm.maxDelegates": "Número de delegados",
  "schoolForm.sponsorsAttending": "Sponsors que asisten",
  "schoolForm.additionalChaperones": "Sponsors que asisten",
  "schoolForm.additionalChaperoneContacts": "Contactos de sponsors",
  "schoolForm.sponsorName": "Nombre del sponsor {n}",
  "schoolForm.sponsorEmail": "Correo del sponsor {n}",
  "schoolForm.sponsorPhone": "Teléfono del sponsor {n}",
  "schoolForm.sponsorNamesHint":
    "Escribe el nombre, correo y teléfono de cada sponsor que va a asistir.",
  "schoolForm.sponsorsMinHint":
    "Mínimo 1, a menos que ya hayas pagado la cuota de sponsor con otra delegación.",
  "schoolForm.sponsorsCovered":
    "Mismos sponsors que mi otra delegación de SICMUN — no cobrar de nuevo la cuota de sponsor",
  "schoolForm.sponsorsCoveredHint":
    "Úsalo si ya registraste otra conferencia (por ejemplo MS y HS) y ahí pagaste la cuota de sponsor.",
  "schoolForm.experienceOnly": "Indica el nivel de experiencia de tu lista. Los comités se asignan después.",
  "schoolForm.payment": "Forma de pago",
  "schoolForm.estimated": "Total estimado",

  "check.payByCheck": "Pagar con cheque",
  "check.instructions":
    "Manda tu cheque junto con la factura. No envíes efectivo. Descarga el W-9 si tu escuela lo necesita.",
  "check.w9": "Descargar W-9 (PDF)",

  "admin.dashboard": "Panel",
  "admin.delegates": "Delegados",
  "admin.schools": "Escuelas",
  "admin.committees": "Comités",
  "admin.assignments": "Asignaciones",
  "admin.payments": "Pagos",
  "admin.invites": "Invitaciones",
  "admin.checkIn": "Check-in",
  "admin.overview": "Resumen",
  "admin.overviewBody":
    "Todo lo que está pasando ahora en SICMUN Jr. y SICMUN HS.",
  "admin.notifyTitle": "Avisos por correo",
  "admin.notifyBody":
    "Activa avisos cuando alguien se registre solo, cree una delegación o se agregue a una lista escolar.",
  "admin.notifyLabel": "Quiero correos de registros nuevos",
  "admin.notifyOn": "Avisos activos — te llegarán a {email}.",
  "admin.notifyOff": "Avisos apagados — no te van a llegar correos de registro.",
  "admin.quickLinks": "Accesos rápidos",
  "admin.recent": "Registros recientes",
  "admin.noActivity": "Todavía no hay actividad reciente.",

  "sponsor.title": "Panel del asesor",
  "sponsor.nextStepsTitle": "Datos de los delegados",
  "sponsor.nextStepsBody":
    "No necesitas cargar nombres de estudiantes aquí. SICMUN te mandará una hoja de cálculo más adelante.",
  "sponsor.addStudent": "Agregar otro estudiante",
  "sponsor.addStudentBody":
    "Llena todos sus datos de registro y agrégalo a la lista.",
  "sponsor.addCta": "Agregar estudiante a la lista",
  "sponsor.addDelegatesTitle": "Agregar delegados",
  "sponsor.addDelegatesBody":
    "Agrega lugares a esta delegación ya pagada. Solo se cobra la cuota actual por delegado. No se vuelven a cobrar la cuota de escuela ni la de sponsor.",
  "sponsor.addDelegatesConference": "Conferencia",
  "sponsor.addDelegatesCount": "Delegados por agregar",
  "sponsor.addDelegatesPrice": "{price} cada uno · {total} a pagar",
  "sponsor.addDelegatesExperience":
    "Principiante, intermedio y avanzado deben sumar el número de delegados que estás agregando.",
  "sponsor.addDelegatesCard": "Tarjeta",
  "sponsor.addDelegatesCardHint": "Paga ahora con Stripe",
  "sponsor.addDelegatesCheck": "Cheque",
  "sponsor.addDelegatesCheckHint": "Te enviamos la factura de estos lugares",
  "sponsor.addDelegatesPay": "Pagar {total}",
  "sponsor.addDelegatesInvoice": "Enviar factura por {total}",
  "sponsor.addDelegatesCheckSent":
    "Factura enviada. Estos lugares se agregan cuando recibamos el cheque.",
  "sponsor.save": "Guardar",
  "sponsor.remove": "Quitar",
  "common.loading": "Cargando…",
  "common.error": "Algo salió mal.",
};

export const dictionaries: Record<Locale, Record<MessageKey, string>> = {
  en: { ...en },
  es,
};

export function translate(
  locale: Locale,
  key: MessageKey,
  vars?: Record<string, string | number>,
): string {
  let text = dictionaries[locale][key] ?? dictionaries.en[key] ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}
