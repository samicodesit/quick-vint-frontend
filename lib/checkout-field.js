// Keep the address inside the extension origin. Only validity crosses the frame.
(() => {
  const input = document.querySelector("input");
  const labels = {
    nl: ["E-mail voor bonnen en accountherstel", "jij"],
    fr: ["E-mail pour reçus et récupération du compte", "vous"],
    de: ["E-Mail für Belege und Kontowiederherstellung", "du"],
    es: ["Correo para recibos y recuperar la cuenta", "tu"],
    it: ["Email per ricevute e recupero account", "tu"],
    pl: ["E-mail do potwierdzeń i odzyskiwania konta", "ty"],
    pt: ["Email para recibos e recuperação da conta", "tu"],
    cs: ["E-mail pro účtenky a obnovu účtu", "vy"],
    da: ["E-mail til kvitteringer og gendannelse af konto", "dig"],
    el: ["Email για αποδείξεις και ανάκτηση λογαριασμού", "maria"],
    hr: ["E-pošta za potvrde i oporavak računa", "ti"],
    fi: ["Sähköposti kuitteihin ja tilin palautukseen", "sina"],
    hu: ["E-mail a nyugtákhoz és a fiók helyreállításához", "te"],
    lt: ["El. paštas kvitams ir paskyrai atkurti", "tu"],
    ro: ["E-mail pentru chitanțe și recuperarea contului", "tu"],
    sk: ["E-mail na účtenky a obnovenie účtu", "ty"],
    sv: ["E-post för kvitton och kontoåterställning", "du"],
  };
  const code = location.hash.slice(1).toLowerCase().split(/[-_]/)[0];
  const lang = code === "cz" ? "cs" : code;
  if (Object.hasOwn(labels, lang)) {
    const [label, name] = labels[lang];
    document.documentElement.lang = lang;
    document.title = document.querySelector("span").textContent = label;
    input.placeholder = name + "@example.com";
  }
  const codes = {
    en: ["Email address", "Enter the 6-digit code.", "Change email", "Verify code", "Could not send a code. Try again.", "Could not verify the code. Try again.", "Send code"],
    fr: ["Adresse e-mail", "Saisissez le code à 6 chiffres.", "Changer d’adresse e-mail", "Vérifier le code", "Impossible d’envoyer le code. Réessayez.", "Impossible de vérifier le code. Réessayez.", "Envoyer le code"],
    cs: ["E-mailová adresa", "Zadejte šestimístný kód.", "Změnit e-mail", "Ověřit kód", "Kód se nepodařilo odeslat. Zkuste to znovu.", "Kód se nepodařilo ověřit. Zkuste to znovu.", "Poslat kód"],
    da: ["E-mailadresse", "Indtast den 6-cifrede kode.", "Skift e-mail", "Bekræft kode", "Koden kunne ikke sendes. Prøv igen.", "Koden kunne ikke bekræftes. Prøv igen.", "Send kode"],
    nl: ["E-mailadres", "Voer de 6-cijferige code in.", "E-mailadres wijzigen", "Code verifiëren", "Kan de code niet versturen. Probeer het opnieuw.", "De code kon niet worden geverifieerd. Probeer het opnieuw.", "Code sturen"],
    de: ["E-Mail-Adresse", "Gib den 6-stelligen Code ein.", "E-Mail ändern", "Code bestätigen", "Code konnte nicht gesendet werden. Versuche es erneut.", "Der Code konnte nicht bestätigt werden. Versuche es erneut.", "Code senden"],
    el: ["Διεύθυνση email", "Εισαγάγετε τον 6ψήφιο κωδικό.", "Αλλαγή email", "Επαλήθευση κωδικού", "Ο κωδικός δεν στάλθηκε. Δοκιμάστε ξανά.", "Δεν ήταν δυνατή η επαλήθευση του κωδικού. Δοκιμάστε ξανά.", "Αποστολή κωδικού"],
    hr: ["Adresa e-pošte", "Unesite šesteroznamenkasti kod.", "Promijeni e-poštu", "Potvrdi kod", "Kod nije poslan. Pokušaj ponovno.", "Kod nije moguće potvrditi. Pokušajte ponovno.", "Pošalji kod"],
    fi: ["Sähköpostiosoite", "Kirjoita 6-numeroinen koodi.", "Vaihda sähköposti", "Vahvista koodi", "Koodia ei voitu lähettää. Yritä uudelleen.", "Koodin vahvistaminen epäonnistui. Yritä uudelleen.", "Lähetä koodi"],
    hu: ["E-mail-cím", "Írd be a 6 számjegyű kódot.", "E-mail módosítása", "Kód ellenőrzése", "Nem sikerült elküldeni a kódot. Próbáld újra.", "Nem sikerült ellenőrizni a kódot. Próbáld újra.", "Kód küldése"],
    it: ["Indirizzo email", "Inserisci il codice a 6 cifre.", "Cambia email", "Verifica codice", "Impossibile inviare il codice. Riprova.", "Impossibile verificare il codice. Riprova.", "Invia codice"],
    lt: ["El. pašto adresas", "Įveskite 6 skaitmenų kodą.", "Keisti el. paštą", "Patvirtinti kodą", "Nepavyko išsiųsti kodo. Bandykite dar kartą.", "Nepavyko patvirtinti kodo. Bandykite dar kartą.", "Siųsti kodą"],
    pl: ["Adres e-mail", "Wpisz 6-cyfrowy kod.", "Zmień e-mail", "Potwierdź kod", "Nie udało się wysłać kodu. Spróbuj ponownie.", "Nie udało się potwierdzić kodu. Spróbuj ponownie.", "Wyślij kod"],
    pt: ["Endereço de email", "Introduz o código de 6 dígitos.", "Alterar email", "Verificar código", "Não foi possível enviar o código. Tenta novamente.", "Não foi possível verificar o código. Tenta novamente.", "Enviar código"],
    ro: ["Adresă de email", "Introdu codul de 6 cifre.", "Schimbă emailul", "Verifică codul", "Codul nu a putut fi trimis. Încearcă din nou.", "Codul nu a putut fi verificat. Încearcă din nou.", "Trimite codul"],
    es: ["Correo electrónico", "Introduce el código de 6 dígitos.", "Cambiar correo", "Verificar código", "No se pudo enviar el código. Inténtalo de nuevo.", "No se pudo verificar el código. Inténtalo de nuevo.", "Enviar código"],
    sk: ["E-mailová adresa", "Zadajte 6-miestny kód.", "Zmeniť e-mail", "Overiť kód", "Kód sa nepodarilo odoslať. Skúste to znova.", "Kód sa nepodarilo overiť. Skúste to znova.", "Poslať kód"],
    sv: ["E-postadress", "Ange den 6-siffriga koden.", "Ändra e-post", "Verifiera kod", "Koden kunde inte skickas. Försök igen.", "Det gick inte att verifiera koden. Försök igen.", "Skicka kod"],
  };
  let revision = 0;
  let queue = Promise.resolve();
  const [emailLabel, codeLabel, changeLabel, verifyLabel, sendError, verifyError, sendLabel] =
    Object.hasOwn(codes, lang) ? codes[lang] : codes.en;
  const label = input.closest("label");
  const caption = label.querySelector("span");
  const receipt = caption.textContent;
  const verify = document.getElementById("verify");
  const token = document.getElementById("otp");
  const act = document.getElementById("act");
  const change = document.getElementById("change");
  verify.querySelector("label").textContent = codeLabel;
  change.textContent = changeLabel;
  let nonce, subscription = false, checking = false, busy = false, resendAfter = 0, lastEmail = "";
  const notify = error => parent.postMessage({type:"AL_CHECKOUT_NOTICE", error}, "*");
  function display() {
    label.hidden = subscription && checking;
    verify.hidden = !label.hidden;
    act.hidden = !subscription;
    input.readOnly = token.readOnly = change.disabled = act.disabled = busy;
    caption.textContent = subscription ? emailLabel : receipt;
    act.textContent = checking ? verifyLabel : sendLabel;
    if (busy) act.textContent = "…";
  }
  change.onclick = () => {
    if (busy) return;
    checking = false;
    token.value = "";
    notify("");
    display();
    input.focus({preventScroll:true});
  };
  token.oninput = () => {
    token.value = token.value.replace(/\D/g,"");
    token.removeAttribute("aria-invalid");
    notify("");
  };
  const address = () => input.value.trim().toLowerCase();
  async function submit(event) {
    if (!event.isTrusted || !subscription || !nonce || busy) return;
    const active = checking ? token : input;
    if (checking ? !/^\d{6}$/.test(token.value) : !input.validity.valid) {
      active.setAttribute("aria-invalid", "true");
      active.focus({preventScroll:true});
      return;
    }
    notify("");
    if (!checking && lastEmail === address() && Date.now() < resendAfter) {
      checking = true;
      display();
      return;
    }
    busy = true;
    display();
    try {
      await queue;
      if (!subscription) return;
      const result = await chrome.runtime.sendMessage({
        type:checking ? "GUEST_CHECKOUT_CODE" : "GUEST_CHECKOUT_EMAIL",
        nonce, email:address(), ...(checking ? {token:token.value} : {}),
      });
      if (!result?.ok && result?.error !== "cooldown") throw Error();
      if (checking) {
        token.value = "";
        return;
      }
      checking = true;
      lastEmail = address();
      resendAfter = Date.now()+60000;
    } catch {
      if (subscription) notify(checking ? verifyError : sendError);
      if (checking) {
        token.value = "";
        token.setAttribute("aria-invalid","true");
      }
    } finally {
      busy = false;
      display();
      if (subscription && checking && event.type === "keydown") token.focus({preventScroll:true});
    }
  }
  act.onclick = submit;
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") parent.postMessage({type:"AL_CHECKOUT_ESCAPE"}, "*");
    if (event.key === "Enter" && !event.repeat && [token,input].includes(event.target)) void submit(event);
  });
  function sync() {
    if (address() !== lastEmail) {
      checking = false;
      token.value = "";
    }
    const current = ++revision;
    const email = input.validity.valid ? input.value.trim() : "";
    input.removeAttribute("aria-invalid");
    queue = queue.then(async () => {
      if (current !== revision) return;
      const response = await chrome.runtime.sendMessage({type:"GUEST_CHECKOUT_FIELD", email});
      if (current === revision) parent.postMessage({type:"AL_CHECKOUT_VALIDITY",valid:!!response?.valid}, "*");
    }).catch(() => {
      parent.postMessage({type:"AL_CHECKOUT_VALIDITY",valid:false}, "*");
    });
  }
  input.addEventListener("input", sync);
  input.addEventListener("change", sync);
  window.addEventListener("message", event => {
    if (event.source !== parent) return;
    if (event.data?.type === "AL_CHECKOUT_MODE" && typeof event.data.nonce === "string") {
      if (nonce && event.data.nonce !== nonce) return;
      nonce = event.data.nonce;
      subscription = event.data.subscription === true;
      display();
      return;
    }
    if (event.data !== "AL_CHECKOUT_INVALID") return;
    input.setAttribute("aria-invalid","true");
    input.focus({preventScroll:true});
  });
  sync();
})();
