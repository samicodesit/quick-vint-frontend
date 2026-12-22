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
  let revision = 0;
  let queue = Promise.resolve();
  function sync() {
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
  input.addEventListener("keydown", event => {
    if (event.key === "Escape") parent.postMessage({type:"AL_CHECKOUT_ESCAPE"}, "*");
  });
  window.addEventListener("message", event => {
    if (event.source !== parent || event.data !== "AL_CHECKOUT_INVALID") return;
    input.setAttribute("aria-invalid","true");
    input.focus({preventScroll:true});
  });
  sync();
})();
