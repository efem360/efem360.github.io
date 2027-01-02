(()=>{"use strict";const host=document.querySelector(".profiles.wrap");if(!host||host.querySelector(".verified-badges"))return;
const labels={
en:["Certificates","Documents","No documents published yet."],
am:["ሰርተፊኬቶች","ሰነዶች","እስካሁን የታተመ ሰነድ የለም።"],ar:["الشهادات","المستندات","لم تُنشر مستندات بعد."],az:["Sertifikatlar","Sənədlər","Hələ sənəd yayımlanmayıb."],bg:["Сертификати","Документи","Все още няма публикувани документи."],bn:["সনদপত্র","নথি","এখনও কোনো নথি প্রকাশিত হয়নি।"],cs:["Certifikáty","Dokumenty","Zatím nebyly zveřejněny žádné dokumenty."],da:["Certifikater","Dokumenter","Ingen dokumenter er udgivet endnu."],de:["Zertifikate","Dokumente","Noch keine Dokumente veröffentlicht."],el:["Πιστοποιητικά","Έγγραφα","Δεν έχουν δημοσιευτεί ακόμη έγγραφα."],es:["Certificados","Documentos","Todavía no hay documentos publicados."],et:["Sertifikaadid","Dokumendid","Dokumente pole veel avaldatud."],fa:["گواهی‌نامه‌ها","اسناد","هنوز سندی منتشر نشده است."],fi:["Sertifikaatit","Asiakirjat","Asiakirjoja ei ole vielä julkaistu."],fil:["Mga sertipiko","Mga dokumento","Wala pang nailalathalang dokumento."],fr:["Certificats","Documents","Aucun document publié pour l'instant."],gu:["પ્રમાણપત્રો","દસ્તાવેજો","હજુ કોઈ દસ્તાવેજ પ્રકાશિત થયો નથી."],he:["תעודות","מסמכים","טרם פורסמו מסמכים."],hi:["प्रमाणपत्र","दस्तावेज़","अभी कोई दस्तावेज़ प्रकाशित नहीं हुआ है।"],hr:["Certifikati","Dokumenti","Dokumenti još nisu objavljeni."],hu:["Tanúsítványok","Dokumentumok","Még nincs közzétett dokumentum."],hy:["Վկայականներ","Փաստաթղթեր","Փաստաթղթեր դեռ չեն հրապարակվել։"],id:["Sertifikat","Dokumen","Belum ada dokumen yang diterbitkan."],it:["Certificati","Documenti","Nessun documento ancora pubblicato."],ja:["証明書","書類","公開された書類はまだありません。"],ka:["სერტიფიკატები","დოკუმენტები","დოკუმენტები ჯერ არ გამოქვეყნებულა."],kk:["Сертификаттар","Құжаттар","Құжаттар әлі жарияланбаған."],km:["វិញ្ញាបនបត្រ","ឯកសារ","មិនទាន់មានឯកសារបោះពុម្ពផ្សាយទេ។"],ko:["인증서","문서","아직 공개된 문서가 없습니다."],lo:["ໃບຢັ້ງຢືນ","ເອກະສານ","ຍັງບໍ່ມີເອກະສານເຜີຍແຜ່."],lt:["Sertifikatai","Dokumentai","Dokumentų dar nepaskelbta."],lv:["Sertifikāti","Dokumenti","Dokumenti vēl nav publicēti."],mn:["Гэрчилгээ","Баримт бичиг","Одоогоор баримт бичиг нийтлэгдээгүй."],mr:["प्रमाणपत्रे","दस्तऐवज","अद्याप कोणतेही दस्तऐवज प्रकाशित झालेले नाहीत."],ms:["Sijil","Dokumen","Belum ada dokumen diterbitkan."],my:["လက်မှတ်များ","စာရွက်စာတမ်းများ","စာရွက်စာတမ်း မထုတ်ပြန်ရသေးပါ။"],nb:["Sertifikater","Dokumenter","Ingen dokumenter er publisert ennå."],ne:["प्रमाणपत्रहरू","कागजातहरू","अहिलेसम्म कुनै कागजात प्रकाशित भएको छैन।"],nl:["Certificaten","Documenten","Nog geen documenten gepubliceerd."],pa:["ਸਰਟੀਫਿਕੇਟ","ਦਸਤਾਵੇਜ਼","ਹਾਲੇ ਕੋਈ ਦਸਤਾਵੇਜ਼ ਪ੍ਰਕਾਸ਼ਿਤ ਨਹੀਂ ਹੋਇਆ।"],pl:["Certyfikaty","Dokumenty","Nie opublikowano jeszcze dokumentów."],"pt-br":["Certificados","Documentos","Nenhum documento publicado ainda."],ro:["Certificate","Documente","Încă nu au fost publicate documente."],ru:["Сертификаты","Документы","Документы пока не опубликованы."],si:["සහතික","ලේඛන","තවම ලේඛන පළ කර නොමැත."],sk:["Certifikáty","Dokumenty","Zatiaľ neboli zverejnené žiadne dokumenty."],sl:["Certifikati","Dokumenti","Dokumenti še niso objavljeni."],sq:["Certifikata","Dokumente","Nuk janë publikuar ende dokumente."],sr:["Сертификати","Документи","Документи још нису објављени."],sv:["Certifikat","Dokument","Inga dokument har publicerats ännu."],sw:["Vyeti","Nyaraka","Hakuna nyaraka zilizochapishwa bado."],ta:["சான்றிதழ்கள்","ஆவணங்கள்","இதுவரை ஆவணங்கள் வெளியிடப்படவில்லை."],te:["ధృవపత్రాలు","పత్రాలు","ఇంకా పత్రాలు ప్రచురించబడలేదు."],th:["ใบรับรอง","เอกสาร","ยังไม่มีเอกสารที่เผยแพร่"],tr:["Sertifikalar","Belgeler","Henüz belge yayınlanmadı."],uk:["Сертифікати","Документи","Документи ще не опубліковано."],ur:["سرٹیفکیٹس","دستاویزات","ابھی کوئی دستاویز شائع نہیں ہوئی۔"],uz:["Sertifikatlar","Hujjatlar","Hozircha hujjatlar e’lon qilinmagan."],vi:["Chứng chỉ","Tài liệu","Chưa có tài liệu được công bố."],zh:["证书","文档","暂无已发布文档。"]};
const lang=(document.documentElement.lang||"en").toLowerCase();const locale=labels[lang]||labels[location.pathname.split("/")[1]]||labels.en;
const descriptions={
en:["Google Cloud and NVIDIA community membership","Gemini Agent Ready program badge","Google I/O 2023 event attendance","Google Developer Program membership","Merged pull requests · bronze tier","Merged a pull request without review","Rapidly closed an issue or pull request"],
am:["የ Google Cloud እና NVIDIA ማህበረሰብ አባልነት","የ Gemini Agent Ready ፕሮግራም ባጅ","የ Google I/O 2023 ተሳትፎ","የ Google Developer Program አባልነት","የተዋሃዱ የ pull request ጥያቄዎች · ነሐስ","ያለ ግምገማ የተዋሃደ pull request","በፍጥነት የተዘጋ issue ወይም pull request"],
ar:["عضوية مجتمع Google Cloud وNVIDIA","شارة برنامج Gemini Agent Ready","حضور فعالية Google I/O 2023","عضوية Google Developer Program","طلبات دمج مدمجة · المستوى البرونزي","دمج طلب سحب دون مراجعة","إغلاق سريع لمشكلة أو طلب سحب"],
az:["Google Cloud və NVIDIA icma üzvlüyü","Gemini Agent Ready proqram nişanı","Google I/O 2023 tədbirində iştirak","Google Developer Program üzvlüyü","Birləşdirilmiş pull request-lər · bürünc səviyyə","Baxış olmadan pull request birləşdirmə","Issue və ya pull request-in tez bağlanması"],
bg:["Членство в общността Google Cloud и NVIDIA","Значка на програмата Gemini Agent Ready","Участие в Google I/O 2023","Членство в Google Developer Program","Слети pull request-и · бронзово ниво","Слят pull request без преглед","Бързо затворен issue или pull request"],
bn:["Google Cloud ও NVIDIA সম্প্রদায়ের সদস্যপদ","Gemini Agent Ready প্রোগ্রামের ব্যাজ","Google I/O 2023 ইভেন্টে অংশগ্রহণ","Google Developer Program সদস্যপদ","মার্জ করা পুল রিকোয়েস্ট · ব্রোঞ্জ স্তর","পর্যালোচনা ছাড়া পুল রিকোয়েস্ট মার্জ","দ্রুত ইস্যু বা পুল রিকোয়েস্ট বন্ধ"],
cs:["Členství v komunitě Google Cloud a NVIDIA","Odznak programu Gemini Agent Ready","Účast na Google I/O 2023","Členství v Google Developer Program","Sloučené pull requesty · bronzová úroveň","Sloučení pull requestu bez kontroly","Rychlé uzavření issue nebo pull requestu"],
da:["Medlemskab af Google Cloud- og NVIDIA-fællesskabet","Gemini Agent Ready-programmærke","Deltagelse i Google I/O 2023","Medlemskab af Google Developer Program","Flettede pull requests · bronzeniveau","Flettet pull request uden review","Hurtigt lukket issue eller pull request"],
de:["Mitgliedschaft in der Google Cloud- und NVIDIA-Community","Abzeichen des Gemini Agent Ready-Programms","Teilnahme an Google I/O 2023","Mitgliedschaft im Google Developer Program","Zusammengeführte Pull Requests · Bronze","Pull Request ohne Review zusammengeführt","Issue oder Pull Request rasch geschlossen"],
el:["Μέλος της κοινότητας Google Cloud και NVIDIA","Σήμα του προγράμματος Gemini Agent Ready","Συμμετοχή στο Google I/O 2023","Μέλος του Google Developer Program","Συγχωνευμένα pull requests · χάλκινη βαθμίδα","Συγχώνευση pull request χωρίς έλεγχο","Γρήγορο κλείσιμο issue ή pull request"],
es:["Membresía en la comunidad de Google Cloud y NVIDIA","Insignia del programa Gemini Agent Ready","Asistencia a Google I/O 2023","Membresía en Google Developer Program","Pull requests fusionadas · nivel bronce","Fusión de una pull request sin revisión","Cierre rápido de un issue o pull request"],
et:["Google Cloudi ja NVIDIA kogukonna liikmesus","Gemini Agent Ready programmi märk","Osalemine Google I/O 2023 üritusel","Google Developer Programi liikmesus","Ühendatud pull request'id · pronkstase","Pull request ühendati ülevaatuseta","Issue või pull request suleti kiiresti"],
fa:["عضویت در جامعه Google Cloud و NVIDIA","نشان برنامه Gemini Agent Ready","شرکت در رویداد Google I/O 2023","عضویت در Google Developer Program","درخواست‌های ادغام‌شده · سطح برنز","ادغام درخواست بدون بازبینی","بستن سریع یک مسئله یا درخواست ادغام"],
fi:["Google Cloud- ja NVIDIA-yhteisön jäsenyys","Gemini Agent Ready -ohjelman merkki","Osallistuminen Google I/O 2023 -tapahtumaan","Google Developer Program -jäsenyys","Yhdistetyt pull requestit · pronssitaso","Pull request yhdistetty ilman katselmointia","Issue tai pull request suljettu nopeasti"],
fil:["Miyembro ng komunidad ng Google Cloud at NVIDIA","Badge ng Gemini Agent Ready program","Dumalo sa Google I/O 2023","Miyembro ng Google Developer Program","Mga pinagsamang pull request · antas na bronze","Pinagsamang pull request nang walang review","Mabilis na isinara ang issue o pull request"],
fr:["Membre de la communauté Google Cloud et NVIDIA","Badge du programme Gemini Agent Ready","Participation à Google I/O 2023","Adhésion au Google Developer Program","Pull requests fusionnées · niveau bronze","Pull request fusionnée sans revue","Fermeture rapide d'une issue ou pull request"],
gu:["Google Cloud અને NVIDIA સમુદાયની સભ્યતા","Gemini Agent Ready કાર્યક્રમનો બેજ","Google I/O 2023 કાર્યક્રમમાં હાજરી","Google Developer Program સભ્યતા","મર્જ થયેલી પુલ રિક્વેસ્ટ · કાંસ્ય સ્તર","સમીક્ષા વિના પુલ રિક્વેસ્ટ મર્જ","ઇશ્યૂ અથવા પુલ રિક્વેસ્ટ ઝડપથી બંધ"],
he:["חברות בקהילת Google Cloud ו-NVIDIA","תג תוכנית Gemini Agent Ready","השתתפות בכנס Google I/O 2023","חברות ב-Google Developer Program","בקשות משיכה שמוזגו · דרגת ארד","מיזוג בקשת משיכה ללא סקירה","סגירה מהירה של דיווח או בקשת משיכה"],
hi:["Google Cloud और NVIDIA समुदाय की सदस्यता","Gemini Agent Ready कार्यक्रम का बैज","Google I/O 2023 में भागीदारी","Google Developer Program की सदस्यता","मर्ज किए गए पुल रिक्वेस्ट · कांस्य स्तर","समीक्षा के बिना पुल रिक्वेस्ट मर्ज","इश्यू या पुल रिक्वेस्ट शीघ्र बंद करना"],
hr:["Članstvo u zajednici Google Cloud i NVIDIA","Značka programa Gemini Agent Ready","Sudjelovanje na Google I/O 2023","Članstvo u Google Developer Program","Spojeni pull requestovi · brončana razina","Spajanje pull requesta bez pregleda","Brzo zatvaranje issuea ili pull requesta"],
hu:["Google Cloud és NVIDIA közösségi tagság","Gemini Agent Ready programjelvény","Részvétel a Google I/O 2023 eseményen","Google Developer Program-tagság","Egyesített pull requestek · bronzszint","Pull request egyesítése felülvizsgálat nélkül","Issue vagy pull request gyors lezárása"],
hy:["Google Cloud և NVIDIA համայնքի անդամակցություն","Gemini Agent Ready ծրագրի կրծքանշան","Մասնակցություն Google I/O 2023 միջոցառմանը","Google Developer Program անդամակցություն","Միավորված pull request-ներ · բրոնզե մակարդակ","Pull request-ի միավորում առանց ստուգման","Issue-ի կամ pull request-ի արագ փակում"],
id:["Keanggotaan komunitas Google Cloud dan NVIDIA","Lencana program Gemini Agent Ready","Partisipasi dalam Google I/O 2023","Keanggotaan Google Developer Program","Pull request yang digabung · tingkat perunggu","Menggabungkan pull request tanpa tinjauan","Menutup issue atau pull request dengan cepat"],
it:["Membro della community Google Cloud e NVIDIA","Badge del programma Gemini Agent Ready","Partecipazione a Google I/O 2023","Adesione al Google Developer Program","Pull request unite · livello bronzo","Pull request unita senza revisione","Chiusura rapida di una issue o pull request"],
ja:["Google Cloud と NVIDIA コミュニティへの参加","Gemini Agent Ready プログラムのバッジ","Google I/O 2023 への参加","Google Developer Program への参加","マージされたプルリクエスト · ブロンズ","レビューなしでプルリクエストをマージ","Issue またはプルリクエストを迅速にクローズ"],
ka:["Google Cloud-ისა და NVIDIA-ს საზოგადოების წევრობა","Gemini Agent Ready პროგრამის ნიშანი","Google I/O 2023-ში მონაწილეობა","Google Developer Program-ის წევრობა","გაერთიანებული pull request-ები · ბრინჯაოს დონე","pull request-ის გაერთიანება განხილვის გარეშე","issue-ის ან pull request-ის სწრაფად დახურვა"],
kk:["Google Cloud және NVIDIA қауымдастығына мүшелік","Gemini Agent Ready бағдарламасының белгісі","Google I/O 2023 шарасына қатысу","Google Developer Program мүшелігі","Біріктірілген pull request · қола деңгейі","Pull request-ті тексерусіз біріктіру","Issue немесе pull request-ті жылдам жабу"],
km:["សមាជិកសហគមន៍ Google Cloud និង NVIDIA","ផ្លាកកម្មវិធី Gemini Agent Ready","ការចូលរួម Google I/O 2023","សមាជិក Google Developer Program","Pull request ដែលបានបញ្ចូល · កម្រិតសំរឹទ្ធ","បញ្ចូល pull request ដោយគ្មានការពិនិត្យ","បិទ issue ឬ pull request យ៉ាងរហ័ស"],
ko:["Google Cloud 및 NVIDIA 커뮤니티 회원","Gemini Agent Ready 프로그램 배지","Google I/O 2023 행사 참석","Google Developer Program 회원","병합된 풀 리퀘스트 · 브론즈 등급","리뷰 없이 풀 리퀘스트 병합","이슈 또는 풀 리퀘스트 신속 종료"],
lo:["ສະມາຊິກຊຸມຊົນ Google Cloud ແລະ NVIDIA","ປ້າຍໂຄງການ Gemini Agent Ready","ເຂົ້າຮ່ວມ Google I/O 2023","ສະມາຊິກ Google Developer Program","pull request ທີ່ລວມແລ້ວ · ລະດັບທອງແດງ","ລວມ pull request ໂດຍບໍ່ກວດທານ","ປິດ issue ຫຼື pull request ຢ່າງໄວ"],
lt:["Narystė Google Cloud ir NVIDIA bendruomenėje","Gemini Agent Ready programos ženklelis","Dalyvavimas Google I/O 2023","Narystė Google Developer Program","Sujungti pull request’ai · bronzos lygis","Pull request sujungtas be peržiūros","Greitai uždarytas issue arba pull request"],
lv:["Dalība Google Cloud un NVIDIA kopienā","Gemini Agent Ready programmas nozīmīte","Dalība Google I/O 2023 pasākumā","Google Developer Program dalībnieks","Apvienoti pull request · bronzas līmenis","Pull request apvienots bez pārskatīšanas","Ātri aizvērts issue vai pull request"],
mn:["Google Cloud болон NVIDIA нийгэмлэгийн гишүүнчлэл","Gemini Agent Ready хөтөлбөрийн тэмдэг","Google I/O 2023 арга хэмжээнд оролцсон","Google Developer Program-ийн гишүүнчлэл","Нэгтгэсэн pull request · хүрэл зэрэг","Хяналтгүйгээр pull request нэгтгэсэн","Issue эсвэл pull request-ийг хурдан хаасан"],
mr:["Google Cloud आणि NVIDIA समुदायाचे सदस्यत्व","Gemini Agent Ready कार्यक्रमाचा बॅज","Google I/O 2023 मध्ये सहभाग","Google Developer Program चे सदस्यत्व","मर्ज केलेल्या पुल रिक्वेस्ट · कांस्य स्तर","पुनरावलोकनाशिवाय पुल रिक्वेस्ट मर्ज","इश्यू किंवा पुल रिक्वेस्ट लवकर बंद"],
ms:["Keahlian komuniti Google Cloud dan NVIDIA","Lencana program Gemini Agent Ready","Penyertaan dalam Google I/O 2023","Keahlian Google Developer Program","Pull request digabungkan · tahap gangsa","Menggabungkan pull request tanpa semakan","Menutup issue atau pull request dengan pantas"],
my:["Google Cloud နှင့် NVIDIA အသိုင်းအဝိုင်းအဖွဲ့ဝင်","Gemini Agent Ready အစီအစဉ်တံဆိပ်","Google I/O 2023 တက်ရောက်မှု","Google Developer Program အဖွဲ့ဝင်","ပေါင်းစည်းထားသည့် pull request များ · ကြေးတံဆိပ်အဆင့်","သုံးသပ်ချက်မပါဘဲ pull request ပေါင်းစည်းမှု","issue သို့မဟုတ် pull request ကို အမြန်ပိတ်ခြင်း"],
nb:["Medlemskap i Google Cloud- og NVIDIA-fellesskapet","Merke for Gemini Agent Ready-programmet","Deltakelse på Google I/O 2023","Medlemskap i Google Developer Program","Sammeslåtte pull requests · bronsenivå","Pull request slått sammen uten gjennomgang","Raskt lukket issue eller pull request"],
ne:["Google Cloud र NVIDIA समुदायको सदस्यता","Gemini Agent Ready कार्यक्रमको ब्याज","Google I/O 2023 मा सहभागिता","Google Developer Program को सदस्यता","मर्ज गरिएका पुल रिक्वेस्ट · कांस्य तह","समीक्षाबिना पुल रिक्वेस्ट मर्ज","इश्यू वा पुल रिक्वेस्ट छिटो बन्द"],
nl:["Lidmaatschap van de Google Cloud- en NVIDIA-community","Badge van het Gemini Agent Ready-programma","Deelname aan Google I/O 2023","Lidmaatschap van Google Developer Program","Samengevoegde pull requests · bronzen niveau","Pull request samengevoegd zonder review","Issue of pull request snel gesloten"],
pa:["Google Cloud ਅਤੇ NVIDIA ਭਾਈਚਾਰੇ ਦੀ ਮੈਂਬਰਸ਼ਿਪ","Gemini Agent Ready ਪ੍ਰੋਗਰਾਮ ਦਾ ਬੈਜ","Google I/O 2023 ਵਿੱਚ ਭਾਗੀਦਾਰੀ","Google Developer Program ਦੀ ਮੈਂਬਰਸ਼ਿਪ","ਮਰਜ ਕੀਤੀਆਂ ਪੁਲ ਰਿਕਵੈਸਟਾਂ · ਕਾਂਸੀ ਪੱਧਰ","ਸਮੀਖਿਆ ਤੋਂ ਬਿਨਾਂ ਪੁਲ ਰਿਕਵੈਸਟ ਮਰਜ","ਇਸ਼ੂ ਜਾਂ ਪੁਲ ਰਿਕਵੈਸਟ ਛੇਤੀ ਬੰਦ"],
pl:["Członkostwo w społeczności Google Cloud i NVIDIA","Odznaka programu Gemini Agent Ready","Udział w Google I/O 2023","Członkostwo w Google Developer Program","Scalone pull requesty · poziom brązowy","Scalony pull request bez przeglądu","Szybkie zamknięcie issue lub pull requestu"],
"pt-br":["Participação na comunidade Google Cloud e NVIDIA","Selo do programa Gemini Agent Ready","Participação no Google I/O 2023","Participação no Google Developer Program","Pull requests mesclados · nível bronze","Pull request mesclado sem revisão","Fechamento rápido de issue ou pull request"],
ro:["Membru al comunității Google Cloud și NVIDIA","Insignă a programului Gemini Agent Ready","Participare la Google I/O 2023","Membru Google Developer Program","Pull requesturi îmbinate · nivel bronz","Pull request îmbinat fără revizuire","Închiderea rapidă a unui issue sau pull request"],
ru:["Участие в сообществе Google Cloud и NVIDIA","Значок программы Gemini Agent Ready","Участие в Google I/O 2023","Участие в Google Developer Program","Объединённые pull request · бронзовый уровень","Объединение pull request без проверки","Быстрое закрытие issue или pull request"],
si:["Google Cloud සහ NVIDIA ප්‍රජා සාමාජිකත්වය","Gemini Agent Ready වැඩසටහන් ලාංඡනය","Google I/O 2023 සහභාගීත්වය","Google Developer Program සාමාජිකත්වය","ඒකාබද්ධ කළ pull request · ලෝකඩ මට්ටම","සමාලෝචනයකින් තොරව pull request ඒකාබද්ධ කිරීම","issue හෝ pull request ඉක්මනින් වසා දැමීම"],
sk:["Členstvo v komunite Google Cloud a NVIDIA","Odznak programu Gemini Agent Ready","Účasť na Google I/O 2023","Členstvo v Google Developer Program","Zlúčené pull requesty · bronzová úroveň","Zlúčenie pull requestu bez kontroly","Rýchle uzavretie issue alebo pull requestu"],
sl:["Članstvo v skupnosti Google Cloud in NVIDIA","Značka programa Gemini Agent Ready","Udeležba na Google I/O 2023","Članstvo v Google Developer Program","Združeni pull requesti · bronasta raven","Združen pull request brez pregleda","Hitra zaprtje issue ali pull requesta"],
sq:["Anëtarësi në komunitetin Google Cloud dhe NVIDIA","Shenjë e programit Gemini Agent Ready","Pjesëmarrje në Google I/O 2023","Anëtarësi në Google Developer Program","Pull request të bashkuara · niveli bronz","Bashkim pull request pa shqyrtim","Mbyllje e shpejtë e issue ose pull request"],
sr:["Чланство у Google Cloud и NVIDIA заједници","Значка програма Gemini Agent Ready","Учешће на Google I/O 2023","Чланство у Google Developer Program","Спојени pull request-ови · бронзани ниво","Спајање pull request-а без прегледа","Брзо затварање issue-а или pull request-а"],
sv:["Medlemskap i Google Cloud- och NVIDIA-gemenskapen","Märke för Gemini Agent Ready-programmet","Deltagande i Google I/O 2023","Medlemskap i Google Developer Program","Sammanfogade pull requests · bronsnivå","Pull request sammanfogad utan granskning","Snabb stängning av issue eller pull request"],
sw:["Uanachama wa jumuiya ya Google Cloud na NVIDIA","Beji ya mpango wa Gemini Agent Ready","Kushiriki Google I/O 2023","Uanachama wa Google Developer Program","Pull request zilizounganishwa · kiwango cha shaba","Kuunganisha pull request bila ukaguzi","Kufunga issue au pull request haraka"],
ta:["Google Cloud மற்றும் NVIDIA சமூக உறுப்பினர்","Gemini Agent Ready திட்டப் பேட்ஜ்","Google I/O 2023 நிகழ்வில் பங்கேற்பு","Google Developer Program உறுப்பினர்","இணைக்கப்பட்ட pull request-கள் · வெண்கல நிலை","மதிப்பாய்வு இல்லாமல் pull request இணைப்பு","issue அல்லது pull request விரைவாக மூடப்பட்டது"],
te:["Google Cloud మరియు NVIDIA కమ్యూనిటీ సభ్యత్వం","Gemini Agent Ready ప్రోగ్రామ్ బ్యాడ్జ్","Google I/O 2023 కార్యక్రమంలో పాల్గొనడం","Google Developer Program సభ్యత్వం","విలీనం చేసిన pull requestలు · కాంస్య స్థాయి","సమీక్ష లేకుండా pull request విలీనం","issue లేదా pull requestను త్వరగా మూసివేయడం"],
th:["สมาชิกชุมชน Google Cloud และ NVIDIA","ป้ายโปรแกรม Gemini Agent Ready","เข้าร่วมงาน Google I/O 2023","สมาชิก Google Developer Program","Pull request ที่ผสานแล้ว · ระดับทองแดง","ผสาน pull request โดยไม่ตรวจทาน","ปิด issue หรือ pull request อย่างรวดเร็ว"],
tr:["Google Cloud ve NVIDIA topluluk üyeliği","Gemini Agent Ready program rozeti","Google I/O 2023 etkinliğine katılım","Google Developer Program üyeliği","Birleştirilen pull request’ler · bronz seviye","İnceleme olmadan birleştirilen pull request","Bir issue veya pull request’i hızla kapatma"],
uk:["Участь у спільноті Google Cloud і NVIDIA","Відзнака програми Gemini Agent Ready","Участь у Google I/O 2023","Участь у Google Developer Program","Об'єднані pull request · бронзовий рівень","Об'єднання pull request без перевірки","Швидке закриття issue або pull request"],
ur:["Google Cloud اور NVIDIA کمیونٹی کی رکنیت","Gemini Agent Ready پروگرام کا بیج","Google I/O 2023 میں شرکت","Google Developer Program کی رکنیت","ضم شدہ پل ریکویسٹ · کانسی کی سطح","جائزے کے بغیر پل ریکویسٹ ضم کرنا","ایشو یا پل ریکویسٹ جلد بند کرنا"],
uz:["Google Cloud va NVIDIA hamjamiyati a’zoligi","Gemini Agent Ready dasturi nishoni","Google I/O 2023 tadbirida ishtirok","Google Developer Program a’zoligi","Birlashtirilgan pull requestlar · bronza daraja","Ko‘rib chiqmasdan pull requestni birlashtirish","Issue yoki pull requestni tez yopish"],
vi:["Thành viên cộng đồng Google Cloud và NVIDIA","Huy hiệu chương trình Gemini Agent Ready","Tham gia sự kiện Google I/O 2023","Thành viên Google Developer Program","Pull request đã hợp nhất · hạng đồng","Hợp nhất pull request không cần đánh giá","Đóng nhanh issue hoặc pull request"],
zh:["Google Cloud 与 NVIDIA 社区成员","Gemini Agent Ready 计划徽章","参加 Google I/O 2023 活动","Google Developer Program 成员","已合并的拉取请求 · 铜级","未审查即合并拉取请求","快速关闭问题或拉取请求"]};
const desc=descriptions[lang]||descriptions[location.pathname.split("/")[1]]||descriptions.en;
const fixedBadges=[["google","nvidia","Google Cloud & NVIDIA community member"],["google","gemini","Gemini Agent Ready"],["google","io","Attendee, Google I/O 2023"],["google","gdp","Joined Google Developer Program"],["github","pull-shark","Pull Shark · x2"],["github","yolo","YOLO"],["github","quickdraw","Quickdraw"]];
const demoNames={en:"Sample document",am:"የሰነድ ምሳሌ",ar:"مستند تجريبي",az:"Nümunə sənəd",bg:"Примерен документ",bn:"নমুনা নথি",cs:"Ukázkový dokument",da:"Eksempeldokument",de:"Beispieldokument",el:"Δείγμα εγγράφου",es:"Documento de ejemplo",et:"Näidisdokument",fa:"سند نمونه",fi:"Esimerkkiasiakirja",fil:"Halimbawang dokumento",fr:"Document d'exemple",gu:"નમૂના દસ્તાવેજ",he:"מסמך לדוגמה",hi:"नमूना दस्तावेज़",hr:"Primjer dokumenta",hu:"Mintadokumentum",hy:"Փաստաթղթի նմուշ",id:"Dokumen contoh",it:"Documento di esempio",ja:"書類サンプル",ka:"საცდელი დოკუმენტი",kk:"Үлгі құжат",km:"ឯកសារគំរូ",ko:"예시 문서",lo:"ເອກະສານຕົວຢ່າງ",lt:"Pavyzdinis dokumentas",lv:"Dokumenta paraugs",mn:"Жишээ баримт бичиг",mr:"नमुना दस्तऐवज",ms:"Dokumen contoh",my:"နမူနာ စာရွက်စာတမ်း",nb:"Eksempeldokument",ne:"नमुना कागजात",nl:"Voorbeelddocument",pa:"ਨਮੂਨਾ ਦਸਤਾਵੇਜ਼",pl:"Przykładowy dokument","pt-br":"Documento de exemplo",ro:"Document demonstrativ",ru:"Пример документа",si:"ආදර්ශ ලේඛනය",sk:"Ukážkový dokument",sl:"Vzorčni dokument",sq:"Dokument shembull",sr:"Пример документа",sv:"Exempeldokument",sw:"Nyaraka ya mfano",ta:"மாதிரி ஆவணம்",te:"నమూనా పత్రం",th:"เอกสารตัวอย่าง",tr:"Örnek belge",uk:"Зразок документа",ur:"نمونہ دستاویز",uz:"Namuna hujjat",vi:"Tài liệu mẫu",zh:"示例文档"};
const demoName=(demoNames[lang]||demoNames[location.pathname.split("/")[1]]||demoNames.en)+" · DEMO";
const demo={title:demoName,preview:"/assets/badges/demo-preview.webp"};
let documents=[],institutionHints=[],docError=false,docStamp="",docLoading=false,docLoaded=false;
const sourceBadges={google:null,github:null};let badgeLoading=false;
function badgeMark(record){
 if(record.platform==="github"){
  const tier=/^x[1-9][0-9]{0,3}$/.test(record.tier||"")?record.tier:record.title?.match(/ · (x[1-9][0-9]{0,3})$/)?.[1];return tier||"";
 }
 if(record.platform==="google"){
  if(Number.isInteger(record.counter)&&record.counter>0&&record.counter<=9999)return String(record.counter);
  const explicit=record.title?.match(/ · x([1-9][0-9]{0,3})$/)?.[1];if(explicit)return explicit;
  // Display one earned instance for the two community badges as requested.
  // The official public profile currently lists each once without a counter.
  if(["Google Cloud & NVIDIA community member","Gemini Agent Ready"].includes(record.title))return "1";
 }
 return "";
}
// Dates verified from the official GitHub profile detail panels on 2027-01-01.
// Tier-specific fallbacks are not reused when a source reports a newer level.
const verifiedGithubDates={"pull-shark:x2":"2026-12-09","yolo:":"2026-12-10","quickdraw:":"2026-12-05"};
function validEarnedDate(value){
 if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const parsed=new Date(value+"T00:00:00Z");return !Number.isNaN(parsed.getTime())&&parsed.toISOString().slice(0,10)===value;
}
function badgeDateLabel(value,language){
 if(!validEarnedDate(value))return "";
 try{return new Intl.DateTimeFormat(language,{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(value+"T00:00:00Z"))}catch{return value}
}
function officialBadgeDescription(record){
 const value=record.description;
 return typeof value==="string"&&value.trim()&&value.length<=1000&&value!==record.title&&!/[<>]/.test(value)&&!/(?:https?:\/\/|javascript:)/i.test(value)?value:"";
}
function githubDateLabel(record,language){
 const source=validEarnedDate(record.earnedDate)?record.earnedDate:verifiedGithubDates[record.id+":"+badgeMark(record)];
 if(!source)return language==="tr"?"Kazanılma tarihi mevcut değil":"Date unavailable";
 try{return new Intl.DateTimeFormat(language,{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(source+"T00:00:00Z"))}
 catch{return source}
}
const fixedRecords=fixedBadges.map((b,i)=>({platform:b[0],id:b[1],title:b[2],description:b[0]==="github"?githubDateLabel({platform:b[0],id:b[1],title:b[2]},lang):desc[i],image:"/assets/badges/"+b[1]+".png"}));
const previewErrors={en:"Preview unavailable.",tr:"Önizleme alınamadı.",am:"ቅድመ እይታ አይገኝም።",ar:"المعاينة غير متاحة.",az:"Önizləmə əlçatan deyil.",bg:"Прегледът не е наличен.",bn:"প্রিভিউ উপলব্ধ নয়।",cs:"Náhled není dostupný.",da:"Forhåndsvisning utilgængelig.",de:"Vorschau nicht verfügbar.",el:"Η προεπισκόπηση δεν είναι διαθέσιμη.",es:"Vista previa no disponible.",et:"Eelvaade pole saadaval.",fa:"پیش‌نمایش در دسترس نیست.",fi:"Esikatselu ei ole saatavilla.",fil:"Hindi available ang preview.",fr:"Aperçu indisponible.",gu:"પૂર્વાવલોકન ઉપલબ્ધ નથી.",he:"התצוגה המקדימה אינה זמינה.",hi:"पूर्वावलोकन उपलब्ध नहीं है।",hr:"Pretpregled nije dostupan.",hu:"Az előnézet nem érhető el.",hy:"Նախադիտումը հասանելի չէ։",id:"Pratinjau tidak tersedia.",it:"Anteprima non disponibile.",ja:"プレビューを表示できません。",ka:"წინასწარი ნახვა მიუწვდომელია.",kk:"Алдын ала қарау қолжетімсіз.",km:"មិនអាចមើលជាមុនបានទេ។",ko:"미리 보기를 사용할 수 없습니다.",lo:"ບໍ່ສາມາດເບິ່ງກ່ອນໄດ້.",lt:"Peržiūra nepasiekiama.",lv:"Priekšskatījums nav pieejams.",mn:"Урьдчилан харах боломжгүй.",mr:"पूर्वावलोकन उपलब्ध नाही.",ms:"Pratonton tidak tersedia.",my:"အစမ်းကြည့်ရှုမှု မရနိုင်ပါ။",nb:"Forhåndsvisning er utilgjengelig.",ne:"पूर्वावलोकन उपलब्ध छैन।",nl:"Voorbeeld niet beschikbaar.",pa:"ਪੂਰਵਦਰਸ਼ਨ ਉਪਲਬਧ ਨਹੀਂ ਹੈ।",pl:"Podgląd niedostępny.","pt-br":"Prévia indisponível.",ro:"Previzualizarea nu este disponibilă.",ru:"Предпросмотр недоступен.",si:"පෙරදසුන ලබා ගත නොහැක.",sk:"Náhľad nie je dostupný.",sl:"Predogled ni na voljo.",sq:"Pamja paraprake nuk është e disponueshme.",sr:"Преглед није доступан.",sv:"Förhandsvisning saknas.",sw:"Hakuna hakikisho.",ta:"முன்னோட்டம் கிடைக்கவில்லை.",te:"ప్రివ్యూ అందుబాటులో లేదు.",th:"ไม่สามารถแสดงตัวอย่างได้",uk:"Попередній перегляд недоступний.",ur:"پیش منظر دستیاب نہیں۔",uz:"Oldindan ko‘rish mavjud emas.",vi:"Không có bản xem trước.",zh:"暂时无法预览。"};
const previewError=previewErrors[lang]||previewErrors[location.pathname.split("/")[1]]||previewErrors.en;
let configPending;
function configAndClient(){
 if(!configPending)configPending=(async()=>{const r=await fetch("/cv/sources.json",{cache:"no-store",credentials:"omit"});
 if(!r.ok)throw Error("Config unavailable");
 return {config:await r.json(),client:await import("/cv/catalog-client.mjs?v=previewperf1")};})().finally(()=>{configPending=null});
 return configPending;
}
const includesDocuments=()=>active==="documents";
async function refreshInstitutionHints(){
 try{const {config,client}=await configAndClient();const hints=await client.loadInstitutionSummary(config);
  if(!docLoaded&&!docError&&includesDocuments()){institutionHints=hints;render()}
 }catch{/* old deployment or unavailable summary: full verified catalogue still works */}
}
async function refreshDocuments(){
 if(docLoading)return;docLoading=true;if(!docLoaded||docError){docError=false;if(includesDocuments())render();else updateCounts()}
 try{const {config,client}=await configAndClient(),cat=await client.loadCatalog(config,{documentCategories:true});
  const next=cat.certificates.map(d=>({...d,base:cat.base,remote:true}));
  const stamp=JSON.stringify(next);const first=!docLoaded;docLoaded=true;docError=false;if(first||stamp!==docStamp){docStamp=stamp;documents=next;if(includesDocuments())render();else updateCounts()}
 }catch{docError=true;docLoaded=false;documents=[];docStamp="error";if(includesDocuments())render();else updateCounts()}finally{docLoading=false}
}
function safeBadge(record,platform){
 if(!record||record.platform!==platform||typeof record.id!=="string"||typeof record.title!=="string"||record.title.length>160)return null;
 try{const u=new URL(record.image);if(u.protocol!=="https:"||u.username||u.password||u.port||u.search||u.hash)return null;
  if(platform==="github"&&(u.hostname!=="github.githubassets.com"||!/^\/assets\/[a-zA-Z0-9_.-]+\.(png|webp|svg)$/.test(u.pathname)))return null;
  if(platform==="google"&&(!["www.gstatic.com","developers.google.com"].includes(u.hostname)||!/^\/(googledevelopers\/)?profile\/badges\/[a-zA-Z0-9_./-]+\.(svg|png|webp)$/.test(u.pathname)||u.pathname.includes("..")))return null;
  const official=officialBadgeDescription(record),date=platform==="github"?githubDateLabel(record,lang):badgeDateLabel(record.earnedDate,lang);
  return {platform,id:record.id,title:record.title,description:official,earnedLabel:date,image:u.href,tier:typeof record.tier==="string"?record.tier:null,counter:Number.isInteger(record.counter)?record.counter:null};
 }catch{return null}
}
async function refreshBadges(){
 if(badgeLoading)return;badgeLoading=true;
 try{const {config,client}=await configAndClient(),data=await client.loadBadges(config);if(data.schemaVersion!==1)throw Error("Badges unavailable");
  let changed=false;
  for(const p of ["google","github"]){if(Array.isArray(data[p])&&data[p].length<=500){const records=data[p].map(x=>safeBadge(x,p)).filter(Boolean);if(records.length!==data[p].length)continue;if(JSON.stringify(sourceBadges[p])!==JSON.stringify(records)){sourceBadges[p]=records;changed=true}}}
  if(changed){if(active!=="documents")render();else updateCounts()}
 }catch{/* preserve the last verified display on temporary upstream failure */}finally{badgeLoading=false}
}
async function previewBlob(record,n=1){
 const {loadPage}=await import("/cv/catalog-client.mjs?v=previewperf1");
 return loadPage(record.base,record.id,n);
}
const make=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e};
const css=make("link");css.rel="stylesheet";css.href="/assets/badges.css?v=a59e5f11b8a8332d";document.head.append(css);
const panel=make("section","verified-badges");panel.hidden=true;panel.setAttribute("aria-labelledby","verified-badges-title");const top=make("div","verified-badges-top");const title=make("h3","verified-badges-title",locale[0]);title.id="verified-badges-title";top.append(title);
const controls=make("div","verified-badges-tabs");controls.setAttribute("role","group");controls.setAttribute("aria-label",locale[0]);const select=make("select","verified-badges-select");select.setAttribute("aria-label",locale[0]);const mobileFilter=make("div","verified-badges-mobile-filter");const mobileIcon=make("img","verified-filter-icon");mobileIcon.alt="";mobileIcon.width=14;mobileIcon.height=14;mobileIcon.hidden=true;const mobileLabel=make("span","verified-filter-label");mobileLabel.setAttribute("aria-hidden","true");const mobileName=make("span","verified-filter-name"),mobileCount=make("span","verified-filter-count");mobileLabel.append(mobileName,mobileCount);mobileFilter.append(mobileIcon,mobileLabel,select);top.append(controls,mobileFilter);
const platforms={google:"Google Developer",github:"GitHub",documents:locale[1]};const brand={google:"/assets/badges/google-brand.png",github:"/assets/badges/github-brand.svg",documents:"/assets/badges/document-icon.svg"};const filters=[["google","Google Developer"],["github","GitHub"],["documents",locale[1]]];const row=make("div","verified-badges-row");row.setAttribute("aria-live","polite");row.setAttribute("aria-label",locale[0]);row.tabIndex=0;row.dir="ltr";
const scrollWrap=make("div","verified-badges-scroll"),rail=make("div","verified-scroll-rail"),back=make("button","verified-scroll-arrow","‹"),forward=make("button","verified-scroll-arrow","›"),range=make("input","verified-scroll-range");
back.type=forward.type="button";back.setAttribute("aria-label",locale[0]+" ←");forward.setAttribute("aria-label",locale[0]+" →");range.type="range";range.min="0";range.max="1000";range.step="10";range.value="0";range.setAttribute("aria-label",locale[0]+" ↔");
rail.append(back,range,forward);scrollWrap.append(row,rail);panel.append(top,scrollWrap);
const sourceCount=key=>key==="documents"?(docLoaded?documents.length:null):(sourceBadges[key]??fixedRecords.filter(b=>b.platform===key)).length;
function countText(key){const n=sourceCount(key);return n===null?"—":"×"+n}
function updateCounts(){
 for(const b of controls.children){const key=b.dataset.filter;b.querySelector(".verified-filter-count").textContent=countText(key)}
 for(const o of select.options)o.textContent=platforms[o.value]+" "+countText(o.value);
 mobileName.textContent=platforms[active];mobileCount.textContent=countText(active);
}
const maxScroll=()=>Math.max(0,row.scrollWidth-row.clientWidth);
function syncRail(){
 const max=maxScroll(),left=Math.max(0,Math.min(max,row.scrollLeft)),overflow=max>1;
 range.disabled=!overflow;back.disabled=!overflow||left<=1;forward.disabled=!overflow||left>=max-1;
 range.value=overflow?String(Math.round(left/max*1000)):"0";range.setAttribute("aria-valuetext",Math.round(Number(range.value)/10)+"%");
 const ratio=overflow?row.clientWidth/row.scrollWidth:1;range.style.setProperty("--rail-thumb",Math.max(12,Math.round(range.clientWidth*ratio))+"px");
 scrollWrap.dataset.before=String(overflow&&left>1);scrollWrap.dataset.after=String(overflow&&left<max-1);
}
function moveRow(delta){row.scrollLeft=Math.max(0,Math.min(maxScroll(),row.scrollLeft+delta));syncRail()}
back.onclick=()=>moveRow(-Math.max(49,Math.floor(row.clientWidth*.65)));
forward.onclick=()=>moveRow(Math.max(49,Math.floor(row.clientWidth*.65)));
range.addEventListener("input",()=>{row.scrollLeft=maxScroll()*Number(range.value)/1000;syncRail()});
row.addEventListener("keydown",e=>{if(e.target!==row)return;if(["ArrowLeft","ArrowRight","Home","End"].includes(e.key)){e.preventDefault();if(e.key==="Home")row.scrollLeft=0;else if(e.key==="End")row.scrollLeft=maxScroll();else moveRow(e.key==="ArrowLeft"?-49:49);syncRail()}});
if(typeof ResizeObserver==="function")new ResizeObserver(syncRail).observe(scrollWrap);

// Viewed document state is private to this browser, never sent to a server.
const documentSeenKey="portfolio.documents.seen.v1";
const documentSeen=new Set();
try{const stored=JSON.parse(localStorage.getItem(documentSeenKey)||"[]");if(Array.isArray(stored))for(const id of stored.slice(-500))if(typeof id==="string"&&/^[a-f0-9]{32}$/.test(id))documentSeen.add(id)}catch{}
// A published institutional logo code defines a group; generic document icons
// are not institutions and never combine unrelated documents.
const ORBIT_PAGE_SIZE=6;
function groupDocuments(records){
 const groups=[],byCode=new Map();
 for(const doc of records){
  const code=doc.icon?.src&&doc.institution&&/^[1-9][0-9]{0,5}$/.test(doc.icon.code)?doc.icon.code:null;
  if(!code){groups.push({code:null,docs:[doc]});continue}
  let group=byCode.get(code);if(!group){group={code,docs:[]};byCode.set(code,group);groups.push(group)}
  group.docs.push(doc);
 }
 return groups;
}
function groupSeen(docs){return docs.length>0&&docs.every(doc=>documentSeen.has(doc.id))}
function orbitPage(docs,page){const total=Math.max(1,Math.ceil(docs.length/ORBIT_PAGE_SIZE)),index=Math.max(0,Math.min(total-1,page));return {index,total,docs:docs.slice(index*ORBIT_PAGE_SIZE,(index+1)*ORBIT_PAGE_SIZE)}}
function nextOrbitPage(docs,page){return page+1<Math.ceil(docs.length/ORBIT_PAGE_SIZE)?page+1:null}
function markDocumentSeen(record,button){
 if(record.platform!=="documents"||!record.remote||!/^[a-f0-9]{32}$/.test(record.id))return;
 documentSeen.add(record.id);button.dataset.seen="true";if(typeof orbitOpen!=="undefined"&&orbitOpen)syncOrbitSeen();
 try{localStorage.setItem(documentSeenKey,JSON.stringify([...documentSeen].slice(-500)))}catch{}
}
let active="google",opened=null,orbitOpen=null,closeTimer=null;const mouse=matchMedia("(hover:hover) and (pointer:fine)");
function close(){clearTimeout(closeTimer);if(opened){if(opened.objectURL)URL.revokeObjectURL(opened.objectURL);opened.el.remove();opened.button.setAttribute("aria-expanded","false");opened.button.removeAttribute("aria-describedby");opened=null;}}
function position(){if(!opened)return;const pop=opened.el,a=(orbitOpen&&orbitOpen.el.contains(opened.button)?orbitOpen.el:opened.button).getBoundingClientRect(),r=pop.getBoundingClientRect(),space=innerWidth-8-a.right;pop.classList.remove("left","below","above");let px=space>=r.width+10?a.right+10:a.left-r.width-10,py=a.top+(a.height-r.height)/2;if(px<8){px=Math.max(8,Math.min(innerWidth-r.width-8,a.left+(a.width-r.width)/2));if(a.bottom+r.height+10<=innerHeight-8){py=a.bottom+10;pop.classList.add("below")}else{py=a.top-r.height-10;pop.classList.add("above")}}else if(px<a.left)pop.classList.add("left");py=Math.max(8,Math.min(innerHeight-r.height-8,py));pop.style.left=px+"px";pop.style.top=py+"px";}
function open(button,record,sticky=false){
 clearTimeout(closeTimer);if(opened?.button===button){if(sticky)opened.sticky=true;return}
 close();const pop=make("div","verified-badge-popover "+record.platform+(record.remote||record.preview?" verified-doc-popover":""));
 pop.id="verified-badge-popover";pop.setAttribute("role","dialog");pop.setAttribute("aria-label",record.title);
 pop.append(make("div","verified-badge-popover-title",record.title));
 let loader=null,im=null;
 if(record.id&&record.remote||record.preview){
  im=make("img","verified-document-preview");im.alt=record.title;
  if(record.remote){
   im.hidden=true;loader=make("div","verified-document-loading");loader.setAttribute("role","status");
   const icon=make("img","verified-document-loading-icon");icon.src="/assets/badges/document-icon.svg";icon.alt="";icon.width=34;icon.height=34;
   const text=lang==="tr"?"Belge yükleniyor…":lang==="en"?"Loading document…":locale[1]+"…";
   const track=make("span","verified-document-loading-track");track.setAttribute("aria-hidden","true");track.append(make("i"));
   loader.append(icon,make("span","verified-document-loading-label",text),track);pop.setAttribute("aria-busy","true");pop.append(loader);
  }else im.src=record.preview;
  pop.append(im);
 }else {
  if(record.earnedLabel)pop.append(make("div","verified-badge-popover-description",record.earnedLabel));
  if(record.description){const detail=make("div","verified-badge-popover-description",record.description);if(record.earnedLabel){detail.style.maxHeight="min(45vh, 280px)";detail.style.overflowY="auto";detail.tabIndex=0}pop.append(detail)}
 }
 document.body.append(pop);button.setAttribute("aria-expanded","true");button.setAttribute("aria-describedby",pop.id);
 opened={el:pop,button,sticky};position();
 if(record.remote){
  const token=opened;let n=1,total=1,seq=0,cacheBytes=0;const cache=new Map();
  if(record.description)pop.append(make("div","verified-badge-popover-description",record.description));
  const fail=()=>{if(opened!==token)return;loader.hidden=true;im.hidden=true;pop.removeAttribute("aria-busy");
   if(!pop.querySelector(".verified-document-error"))pop.append(make("div","verified-badge-popover-description verified-document-error",previewError));position()};
  const update=async(firstBlob=null)=>{
   const current=++seq,page=n;if(opened!==token)return;loader.hidden=false;im.hidden=true;pop.setAttribute("aria-busy","true");
   pop.querySelector(".verified-document-error")?.remove();position();
   try{
    const blob=firstBlob||cache.get(page)||await previewBlob(record,page);
    if(opened!==token||current!==seq)return;
    if(!cache.has(page)&&cacheBytes+blob.size<=8*1024*1024){cache.set(page,blob);cacheBytes+=blob.size}
    if(token.objectURL)URL.revokeObjectURL(token.objectURL);token.objectURL=URL.createObjectURL(blob);
    im.onload=()=>{if(opened!==token||current!==seq)return;loader.hidden=true;im.hidden=false;pop.removeAttribute("aria-busy");markDocumentSeen(record,button);position()};
    im.onerror=()=>{if(opened===token&&current===seq)fail()};im.src=token.objectURL;
   }catch{if(opened===token&&current===seq)fail()}
  };
  // Fetch the validated manifest and only the first protected WebP together.
  // Older deployments fall back to parallel manifest/page requests.
  import("/cv/catalog-client.mjs?v=previewperf1").then(client=>client.loadDocumentPreview(record.base,record.id)).then(({manifest:m,page:first})=>{
   if(opened!==token)return;total=m.pages;
   if(total>1){
    const nav=make("div","verified-badge-popover-description");const prev=make("button","","‹"),next=make("button","","›"),status=make("span","","1 / "+total);
    prev.type=next.type="button";prev.setAttribute("aria-label","Previous page");next.setAttribute("aria-label","Next page");
    const sync=()=>{prev.disabled=n===1;next.disabled=n===total;status.textContent=n+" / "+total};
    prev.onclick=()=>{if(n>1){n--;sync();update()}};next.onclick=()=>{if(n<total){n++;sync();update()}};
    nav.append(prev,status,next);pop.append(nav);sync()
   }
   update(first)
  }).catch(fail)
 }
 pop.addEventListener("pointerenter",()=>clearTimeout(closeTimer));pop.addEventListener("pointerleave",()=>deferClose());
}
function deferClose(){clearTimeout(closeTimer);closeTimer=setTimeout(()=>{if(opened&&!opened.sticky&&document.activeElement!==opened.button)close()},180)}
const documentIcons={technical:"/assets/badges/document-technical.svg",participation:"/assets/badges/document-participation.svg",certificate:"/assets/badges/document-certificate.svg",honor:"/assets/badges/document-honor.svg",other:"/assets/badges/document-participation.svg"};
const generalIcons={"other-1":"participation","other-2":"technical","other-3":"certificate"};
function documentVisual(doc){const category=generalIcons[doc.icon?.code]||doc.category||"other";return {category,image:doc.icon?.src||documentIcons[category]||documentIcons.other,institution:!!doc.icon?.src,institutionName:doc.institution||""}}
function activate(record){const b=make("button","verified-badge "+record.platform);const multi=record.groupDocs?.length>1;if(record.platform==="documents"){b.dataset.category=Object.hasOwn(documentIcons,record.category)?record.category:"other";b.dataset.seen=(multi?groupSeen(record.groupDocs):documentSeen.has(record.id))?"true":"false";if(record.institution)b.classList.add("institution-logo")}b.type="button";const label=(platforms[record.platform]||"")+" · "+record.title+(record.institutionName?" · "+record.institutionName:"");b.setAttribute("aria-label",label);b.title=label;b.setAttribute("aria-expanded","false");b.setAttribute("aria-haspopup","dialog");if(record.image){const i=make("img");i.src=record.image;if(record.institution)i.addEventListener("error",()=>{b.classList.remove("institution-logo");i.src=documentIcons[record.category]||documentIcons.other},{once:true});i.referrerPolicy="no-referrer";i.alt="";i.width=40;i.height=40;b.append(i);const mark=record.platform==="documents"?(multi?"x"+record.groupDocs.length:""):badgeMark(record);if(mark){const count=make("span","verified-badge-mark",mark);count.setAttribute("aria-hidden","true");b.append(count);const repeat=record.platform==="google"?"×"+mark:mark;if(!label.includes(" · "+repeat))b.setAttribute("aria-label",label+" · "+repeat)}}else b.textContent="▤";if(multi){b.classList.add("document-group-trigger");b.addEventListener("click",()=>toggleOrbit(b,record));return b}b.addEventListener("pointerenter",()=>{if(mouse.matches)open(b,record)});b.addEventListener("pointerleave",deferClose);b.addEventListener("focus",()=>{if(mouse.matches)open(b,record)});b.addEventListener("blur",deferClose);b.addEventListener("click",()=>{if(opened?.button===b&&opened.sticky)close();else open(b,record,true)});return b}
function syncOrbitSeen(){
 if(!orbitOpen)return;
 const seen=groupSeen(orbitOpen.record.groupDocs)?"true":"false";
 orbitOpen.button.dataset.seen=seen;orbitOpen.center.dataset.seen=seen;
}
function dismissOrbit(restoreFocus=false){
 if(!orbitOpen)return;
 const state=orbitOpen;orbitOpen=null;
 if(opened&&state.el.contains(opened.button))close();
 state.el.remove();state.button.setAttribute("aria-expanded","false");state.button.removeAttribute("aria-controls");
 if(restoreFocus&&state.button.isConnected)state.button.focus({preventScroll:true});
}
function positionOrbit(){
 if(!orbitOpen)return;
 const a=orbitOpen.button.getBoundingClientRect(),r=orbitOpen.el.getBoundingClientRect();
 // Fixed overlay sits over the real trigger if space allows. Clamp at viewport
 // edges and close when its trigger leaves the visible horizontal badge row.
 const bounds=row.getBoundingClientRect();
 if(a.right<Math.max(0,bounds.left)||a.left>Math.min(innerWidth,bounds.right)||a.bottom<0||a.top>innerHeight){dismissOrbit();return}
 orbitOpen.el.style.left=Math.max(4,Math.min(innerWidth-r.width-4,a.left+a.width/2-r.width/2))+"px";
 orbitOpen.el.style.top=Math.max(4,Math.min(innerHeight-r.height-4,a.top+a.height/2-r.height/2))+"px";
}
function documentRecord(doc,small=false){
 const visual=documentVisual(doc);
 // Every electron uses its own category icon rather than repeating the
 // institution logo; the existing full preview opens from this button.
 if(small){visual.image=documentIcons[visual.category]||documentIcons.other;visual.institution=false}
 return {platform:"documents",title:doc.title,id:doc.id,base:doc.base,description:doc.description,remote:true,...visual};
}
function paintOrbit(state,pageIndex){
 close();state.nodes.replaceChildren();
 const page=orbitPage(state.record.groupDocs,pageIndex);state.page=page.index;
 const slotOrder=[0,1,2,3,4,5];
 for(const [i,doc] of page.docs.entries()){
  const record=documentRecord(doc,true),b=activate(record),angle=(slotOrder[i]*60-90)*Math.PI/180;
  b.classList.add("document-orbit-node");b.style.left=(92+54*Math.cos(angle))+"px";b.style.top=(80+54*Math.sin(angle))+"px";
  const num=page.index*ORBIT_PAGE_SIZE+i+1;
  b.setAttribute("aria-label",num+" / "+state.record.groupDocs.length+" · "+doc.title);
  state.nodes.append(b);
 }
 state.status.hidden=page.total===1;state.status.textContent=(page.index+1)+"/"+page.total;state.center.setAttribute("aria-label",state.record.title+" · "+(page.total>1?(page.index+1)+"/"+page.total+" · ":"")+(lang==="tr"?(page.index+1<page.total?"Sonraki belgeler":"Atom menüsünü kapat"):(page.index+1<page.total?"Next documents":"Close document menu")));
 syncOrbitSeen();
}
function advanceOrbit(state){const next=nextOrbitPage(state.record.groupDocs,state.page);if(next===null){dismissOrbit(true);return}paintOrbit(state,next);state.center.focus({preventScroll:true})}
function toggleOrbit(button,record){
 if(orbitOpen?.button===button){advanceOrbit(orbitOpen);return}
 dismissOrbit();close();
 const el=make("div","document-orbit");el.id="document-orbit-menu";el.setAttribute("role","dialog");el.setAttribute("aria-label",record.title+" · "+record.groupDocs.length);
 const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 184 160");svg.setAttribute("aria-hidden","true");svg.classList.add("document-orbit-lines");
 for(const deg of [30,90,150]){
  const path=document.createElementNS("http://www.w3.org/2000/svg","ellipse");path.setAttribute("cx","92");path.setAttribute("cy","80");path.setAttribute("rx","54");path.setAttribute("ry","19");path.setAttribute("transform","rotate("+deg+" 92 80)");svg.append(path);
 }
 const center=button.cloneNode(true);center.classList.add("document-orbit-center");center.classList.remove("document-group-trigger");center.removeAttribute("aria-controls");center.setAttribute("aria-expanded","true");
 const nodes=make("div","document-orbit-nodes"),status=make("span","document-orbit-page");status.setAttribute("aria-live","polite");center.append(status);
 el.append(svg,center,nodes);document.body.append(el);
 orbitOpen={el,button,record,center,nodes,status,page:0};
 const state=orbitOpen;button.setAttribute("aria-expanded","true");button.setAttribute("aria-controls",el.id);
 center.onclick=()=>advanceOrbit(state);
 paintOrbit(state,0);positionOrbit();if(orbitOpen===state)center.focus({preventScroll:true});
}
let renderedFilter=null;function render(){const previous=renderedFilter===active?row.scrollLeft:0;renderedFilter=active;dismissOrbit();close();row.replaceChildren();
if(includesDocuments())for(const group of groupDocuments(documents)){
 const doc=group.docs[0],record=documentRecord(doc);
 if(group.code){record.groupDocs=group.docs;if(group.docs.length>1){record.title=doc.institution;record.institutionName="";}}
 row.append(activate(record));
}if(includesDocuments()&&!documents.length){
 if(!docLoaded&&!docError){
  // Logos are explicitly published branding hints only, not clickable
  // document records until the full current protected catalogue is verified.
  for(const hint of institutionHints){
   const b=make("button","verified-badge documents institution-logo");b.disabled=true;b.type="button";
   b.setAttribute("aria-label",hint.institution+" · "+(lang==="tr"?"Belgeler yükleniyor":"Loading documents"));
   const i=make("img");i.src=hint.icon.src;i.alt="";i.width=40;i.height=40;b.append(i);row.append(b);
  }
  const dots=make("div","verified-doc-list-loading");dots.setAttribute("role","status");dots.setAttribute("aria-label",lang==="tr"?"Belgeler yükleniyor…":lang==="en"?"Loading documents…":locale[1]+"…");
  for(let i=0;i<3;i++){const dot=make("span");dot.setAttribute("aria-hidden","true");dots.append(dot)}row.append(dots);
 }else if(active==="documents")row.append(make("p","verified-badges-empty",docError?previewError:locale[2]));
}for(const platform of ["google","github"]){if(active!==platform)continue;const records=sourceBadges[platform]??fixedRecords.filter(b=>b.platform===platform);for(const record of records)row.append(activate(record))}
for(const b of controls.children)b.setAttribute("aria-pressed",String(b.dataset.filter===active));select.value=active;mobileFilter.dataset.filter=active;mobileIcon.hidden=!brand[active];if(brand[active])mobileIcon.src=brand[active];updateCounts();row.scrollLeft=previous;syncRail()}
for(const [key,label] of filters){const b=make("button","verified-badges-tab "+key);b.type="button";b.dataset.filter=key;if(brand[key]){const i=make("img","verified-filter-icon");i.src=brand[key];i.alt="";i.width=13;i.height=13;b.append(i)}const labelWrap=make("span","verified-filter-label");labelWrap.append(make("span","verified-filter-name",label),make("span","verified-filter-count","—"));b.append(labelWrap);b.onclick=()=>{active=key;render();if(includesDocuments()&&!docLoaded){refreshInstitutionHints();refreshDocuments()}if(active!=="documents")refreshBadges()};controls.append(b);const o=make("option","",label);o.value=key;select.append(o)}select.onchange=()=>{active=select.value;render();if(includesDocuments()&&!docLoaded){refreshInstitutionHints();refreshDocuments()}if(active!=="documents")refreshBadges()};
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&(opened||orbitOpen)){e.preventDefault();if(opened)close();else dismissOrbit(true)}});
document.addEventListener("pointerdown",e=>{
 if(orbitOpen&&!orbitOpen.el.contains(e.target)&&!orbitOpen.button.contains(e.target)&&!opened?.el.contains(e.target))dismissOrbit();
 if(opened&&!opened.el.contains(e.target)&&!opened.button.contains(e.target))close();
});window.addEventListener("resize",()=>{dismissOrbit();close();syncRail()});
window.addEventListener("scroll",()=>{if(orbitOpen)positionOrbit();if(opened)position()},{passive:true,capture:true});row.addEventListener("scroll",()=>{syncRail();if(orbitOpen)positionOrbit();if(opened){const a=opened.button.getBoundingClientRect(),r=row.getBoundingClientRect();if(row.contains(opened.button)&&(a.right<=r.left||a.left>=r.right))close();else position()}},{passive:true});
host.append(panel);render();refreshBadges();refreshDocuments();document.addEventListener("visibilitychange",()=>{if(!document.hidden){if(includesDocuments())refreshDocuments();if(active!=="documents")refreshBadges()}});css.addEventListener("load",()=>{panel.hidden=false;syncRail()},{once:true});css.addEventListener("error",()=>{panel.hidden=false;syncRail()},{once:true});
})();

