// Inhalte der Landingpages: misfilmli.ch/<seite>
// badge: Hinweis im Kopfbereich, why: drei Gründe, film: Beispielszenen (fiktiv, als Beispiel gekennzeichnet), faq: eigene Fragen
(function () {
  // Nächster Termin eines jährlichen Datums (Monat 1 bis 12)
  function next(m, d) {
    const now = new Date();
    let y = now.getFullYear();
    if (new Date(y, m - 1, d, 23, 59) < now) y++;
    return new Date(y, m - 1, d);
  }
  // n. Sonntag im Monat (Muttertag Schweiz: 2. Sonntag im Mai, Vatertag: 1. Sonntag im Juni)
  function sunday(m, n) {
    const now = new Date();
    for (const y of [now.getFullYear(), now.getFullYear() + 1]) {
      const first = new Date(y, m - 1, 1);
      const day = new Date(y, m - 1, 1 + ((7 - first.getDay()) % 7) + 7 * (n - 1));
      if (day >= new Date(now.getFullYear(), now.getMonth(), now.getDate())) return day;
    }
  }
  const fmt = (d) => d.toLocaleDateString('de-CH', { day: 'numeric', month: 'long' });
  const minus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - n);
  const bis = (d, was) => `Bis ${fmt(minus(d, 2))} bestellen, rechtzeitig ${was}`;

  window.LPDATA = {
    valentinstag: {
      badge: bis(next(2, 14), 'zum Valentinstag'),
      whyT: 'Warum ein Liebesfilm mehr sagt als Blumen',
      why: [
        ['Eure Geschichte, nicht irgendeine', 'Wo ihr euch kennengelernt habt, euer erster Funke, eure Insider. Jede Szene ist echt.'],
        ['Ihr als Filmfiguren', 'Aus euren Fotos werden Figuren im Animationsfilm Look, die euch wirklich ähnlich sehen.'],
        ['Ein Moment zum Teilen', 'Zusammen auf dem Sofa anschauen, lachen, vielleicht ein bisschen weinen. Und für immer behalten.'],
      ],
      film: ['Kletterhalle Luzern, Anfängerkurs. Marco hing mehr im Seil als an der Wand.', 'Lena hielt ihn fest. Und hat nie wieder losgelassen.', 'Seine Geheimwaffe: ein selbstgebackener Zopf. Etwas schief.', 'Vier Uhr früh auf dem Pilatus. Ein Himmel nur für sie.', 'Und wenn es mal wackelt: Lena hält das Seil.'],
      faq: [
        ['Was, wenn wir uns ganz unspektakulär kennengelernt haben?', 'Gerade die kleinen Details machen den Film besonders: der erste Kaffee, ein Spitzname, ein Running Gag. Unsere Schreibhilfe fragt gezielt nach.'],
        ['Kann ich den Film auch zum Jahrestag oder für einen Antrag nutzen?', 'Ja. Wähle einfach den passenden Anlass, der Film passt Ton und Schluss daran an.'],
      ],
    },
    jahrestag: {
      badge: 'Fertig innert 24 Stunden',
      whyT: 'Ein Geschenk, das eure Jahre erzählt',
      why: [
        ['Vom ersten Date bis heute', 'Euer Weg zusammen als Film, mit den Momenten, die nur ihr kennt.'],
        ['Persönlicher geht es nicht', 'Eure Gesichter, eure Orte, eure Sprüche. Erzählt auf Schweizerdeutsch oder Hochdeutsch.'],
        ['Bleibt für immer', 'Zum Herunterladen, am Fernseher anschauen und jedes Jahr wieder.'],
      ],
      film: ['Fünf Jahre ist es her. Ein verregneter Dienstag im Tram 4.', 'Sie lachte über seinen Schirm. Er war rosa.', 'Seither: drei Wohnungen, zwei Katzen, ein Lieblingsitaliener.', 'Und jeden Sonntag derselbe Streit ums letzte Gipfeli.', 'Auf die nächsten fünf. Mindestens.'],
      faq: [['Können auch Kinder oder Haustiere im Film vorkommen?', 'Ja. Zwei Personen sind inbegriffen, jede weitere Figur kostet CHF 5.']],
    },
    hochzeit: {
      badge: 'Das Geschenk, über das am Fest alle reden',
      whyT: 'Warum Brautpaare diesen Film lieben',
      why: [
        ['Ihre Liebesgeschichte', 'Vom Kennenlernen bis zum Ja, mit den Anekdoten, die ihr als Freunde oder Familie kennt.'],
        ['Perfekt fürs Fest', 'Ein Höhepunkt für Apéro oder Abendprogramm, auf der Leinwand oder am Fernseher.'],
        ['Gemeinsam schenken', 'Ideal als Geschenk von Trauzeugen, Freundeskreis oder Familie.'],
      ],
      film: ['Zwei Wege, eine WG Party in Bern. Er brachte Fondue mit. Im Juli.', 'Sie fand das seltsam. Und ein bisschen charmant.', 'Dann kamen Roadtrips, ein Hund namens Pesto und viele Ausreden fürs Joggen.', 'Auf dem Gurten stellte er die Frage. Sie sagte Ja, bevor er fertig war.', 'Heute tanzen sie. Und alle wissen: Das passt.'],
      faq: [['Wir schenken als Gruppe. Wer füllt das aus?', 'Eine Person bestellt und sammelt Fotos und Geschichten. Tipp: Fragt in eurem Gruppenchat nach den besten Anekdoten.']],
    },
    kinderfilm: {
      badge: 'Dein Kind als Held, mit Namen und Kuscheltier',
      whyT: 'Warum Kinder ihren Film immer wieder schauen wollen',
      why: [
        ['Dein Kind ist der Held', 'Mit Drachen, Piraten, im Zauberwald oder im Weltraum. Der Erzähler sagt seinen Namen.'],
        ['Mut statt Angst', 'Im Abenteuer überwindet dein Kind eine kleine Angst. Das macht stark, auch im echten Leben.'],
        ['Mit Hörspiel zum Einschlafen', 'Als Extra gibt es die Geschichte als Hörspiel, rund 10 Minuten zum Einschlafen.'],
      ],
      film: ['Am Morgen seines Geburtstags fand Noah eine leuchtende Feder.', 'Hase Hoppel flüsterte: Komm mit in den Zauberwald!', 'Ein kleiner Dino hatte sein Ei verloren. Nur einer war schnell genug.', 'Im dunklen Tunnel hielt Noah Hoppel ganz fest. Und ging trotzdem.', 'Zur Belohnung: das grösste Schoggiglace des Zauberwalds.'],
      faq: [
        ['Ab welchem Alter passt der Film?', 'Am meisten Freude haben Kinder zwischen 2 und 10 Jahren. Der Film ist immer kindgerecht und nie gruselig.'],
        ['Was passiert mit den Fotos meines Kindes?', 'Die Fotos nutzen wir nur für euren Film. Sie liegen in einem privaten Speicher und werden nicht veröffentlicht.'],
      ],
    },
    geburtstag: {
      badge: 'Fertig innert 24 Stunden',
      whyT: 'Ein Geburtstagsgeschenk, das es nur einmal gibt',
      why: [
        ['Das Geburtstagskind als Star', 'Mit seinen Eigenheiten, Lieblingssprüchen und den Menschen, die ihm wichtig sind.'],
        ['Zum Lachen und Gernhaben', 'Warm erzählt, mit Augenzwinkern. Ideal zum Abspielen an der Party.'],
        ['Kein Staubfänger', 'Digital, persönlich und mit Erinnerungswert statt noch einem Gutschein.'],
      ],
      film: ['Sara, 40. Plant alles. Ausser ihre eigene Party.', 'Ihr Kaffee: nur aus der blauen Tasse. Andere funktionieren nicht.', 'Legendär: die Velotour, bei der sie den Weg kannte. Fast.', 'Heute sind alle da. Und niemand hat sich verfahren.', 'Happy Birthday, Sara. Wir planen ausnahmsweise mal für dich.'],
      faq: [['Geht das auch für einen runden Geburtstag im Team?', 'Ja. Eine Person sammelt Fotos und Anekdoten und bestellt für alle.']],
    },
    muttertag: {
      badge: () => `Muttertag ist am ${fmt(sunday(5, 2))}`,
      whyT: 'Danke sagen, so wie Mama es verdient',
      why: [
        ['Ihre Sprüche, ihr Chaos, ihre Liebe', 'Mama als Filmfigur, erzählt aus der Sicht ihrer Kinder.'],
        ['Tränen garantiert', 'Die schönsten Familiengeschichten in einem Film, den sie immer wieder anschaut.'],
        ['Auch auf Schweizerdeutsch', 'So erzählt, wie ihr zu Hause redet.'],
      ],
      film: ['Sechs Uhr früh. Mama hat schon drei Dinge erledigt.', 'Ihr Treibstoff: Kaffee. Nur aus der blauen Tasse.', 'Und immer derselbe Satz: Es chunnt guet.', 'Weihnachten 2019: Braten vergessen, Rösti für zwölf. Legendär.', 'Danke, Mama. Mit dir chunnt wirklich alles guet.'],
      faq: [['Können mehrere Geschwister zusammen schenken?', 'Ja. Tragt einfach alle Namen ein und ladet Fotos von allen hoch. Jede Person ab der dritten kostet CHF 5.']],
    },
    vatertag: {
      badge: () => `Vatertag ist am ${fmt(sunday(6, 1))}`,
      whyT: 'Für den Papa, der alles schon hat',
      why: [
        ['Seine Witze, seine Macken', 'Papa als Filmfigur, mit den Geschichten, die in der Familie immer wieder erzählt werden.'],
        ['Mal etwas anderes als Socken', 'Ein Geschenk mit Herz und Humor, das er garantiert nicht schon hat.'],
        ['Zum gemeinsamen Anschauen', 'Am Fernseher, mit der ganzen Familie.'],
      ],
      film: ['Papa. Grillmeister. Behauptet er.', 'Sein Navi: braucht er nicht. Sagt er.', 'Unvergessen: das Auto mit offenem Kofferraum in der Waschstrasse.', 'Aber wenn es drauf ankommt, ist er immer da.', 'Danke, Papa. Wir finden den Weg, weil du ihn uns gezeigt hast.'],
      faq: [['Kann der Film auch für Grosspapi sein?', 'Ja. Wähle bei Empfänger «Meinen Grosseltern» oder einfach den passenden Anlass.']],
    },
    weihnachten: {
      badge: bis(next(12, 24), 'zu Heiligabend'),
      whyT: 'Das Geschenk, das man unter dem Baum gemeinsam anschaut',
      why: [
        ['Ihr im Winterwunderland', 'Eure Figuren im verschneiten Dorf, beim Guetzle, Schmücken und Feiern.'],
        ['Euer Jahr in einem Film', 'Mit den Momenten, die dieses Jahr besonders gemacht haben.'],
        ['Last Minute und trotzdem persönlich', 'Fertig innert 24 Stunden, digital per Mail.'],
      ],
      film: ['Der erste Schnee fiel, und Familie Meier war bereit. Fast.', 'Der Baum: wie jedes Jahr ein bisschen schief.', 'Grosi buk Guetzli für ein ganzes Dorf.', 'Und Luna wollte unbedingt den Stern aufsetzen.', 'Frohe Weihnachten. Schön, dass wir uns haben.'],
      faq: [['Wird es rechtzeitig fertig?', 'Der Film ist innert 24 Stunden fertig. Bestellst du rechtzeitig, liegt er vor Heiligabend in deinem Postfach.']],
    },
    silvester: {
      badge: bis(next(12, 31), 'zu Silvester'),
      whyT: 'Euer Jahresrückblick als Film',
      why: [
        ['Die besten Momente eures Jahres', 'Ferien, Neuanfänge, verrückte Pannen: Euer Jahr in einem Film.'],
        ['Der Höhepunkt eurer Silvesterparty', 'Kurz vor Mitternacht zusammen anschauen, lachen und anstossen.'],
        ['Für Paare, Familien und Freunde', 'Für alle, mit denen ihr dieses Jahr erlebt habt.'],
      ],
      film: ['Januar. Grosse Vorsätze. Sport! Ab nächster Woche.', 'Im Sommer: Sardinien, jeden Abend Pizza am Strand.', 'Unvergessen: Papa, das Sofa und der stecken gebliebene Lift.', 'Neue Wohnung, erster Schultag, neue Abenteuer.', 'Drei, zwei, eins: Auf ein neues Jahr mit euch!'],
      faq: [['Kann der Film für eine ganze Freundesgruppe sein?', 'Ja. Tragt alle Namen ein und ladet Fotos hoch. Zwei Personen sind inbegriffen, jede weitere kostet CHF 5.']],
    },
    pensionierung: {
      badge: 'Das Abschiedsgeschenk vom Team oder der Familie',
      whyT: 'Ein Arbeitsleben verdient mehr als einen Blumenstrauss',
      why: [
        ['Die besten Anekdoten', 'Die Geschichten, die im Team seit Jahren erzählt werden, endlich als Film.'],
        ['Stolz und Vorfreude', 'Was geschafft wurde und was jetzt kommt: Reisen, Enkel, Velotouren.'],
        ['Perfekt für die Abschiedsfeier', 'Auf der Leinwand abspielen und gemeinsam anstossen.'],
      ],
      film: ['38 Jahre Lokführer. Nie zu spät. Ausser einmal, wegen einer Kuh.', 'Jeden Freitag: Kuchen fürs ganze Depot.', 'Seine Wortwitze: legendär. Und gefürchtet.', 'Jetzt wartet der Gardasee. Mit dem Velo.', 'Gute Fahrt, Peter. Ab jetzt ohne Fahrplan.'],
      faq: [['Wir sind ein ganzes Team. Wie viele Personen gehen in den Film?', 'Zwei sind inbegriffen, jede weitere Figur kostet CHF 5, bis zu sechs zusätzliche.']],
    },
    abschied: {
      badge: 'Herzlich, mit einem Augenzwinkern',
      whyT: 'Ein Abschied, der in Erinnerung bleibt',
      why: [
        ['Eure gemeinsame Zeit', 'Die Erlebnisse, die euch verbinden, als Film zum Mitnehmen.'],
        ['Ohne Kitsch', 'Warm, dankbar und mit Humor erzählt, nie schwer.'],
        ['Geht überallhin mit', 'Digital per Mail, für die neue Stadt, den neuen Job oder das neue Land.'],
      ],
      film: ['Zwölf Jahre lang roch jeder Freitag nach frischen Gipfeli.', 'Petra wusste immer, wer Kaffee brauchte.', 'Hamburg: Alle verpassten den Zug. Nur Petra hatte einen Plan B.', 'Jetzt beginnt dein nächstes Kapitel.', 'Danke, Petra. Die Gipfeli holen wir jetzt selbst. Versprochen.'],
      faq: [['Passt das auch für Freunde, die auswandern?', 'Ja. Wähle «Abschied», der Film erzählt eure gemeinsame Zeit und gibt gute Wünsche mit.']],
    },
  };
})();
