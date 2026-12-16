import type { MutasyabihatEntry } from '../types/mutqin';

/**
 * Curated canonical Ayat Mutasyabihat database focusing on high-frequency overlaps
 * across Juz 30, Juz 29, Al-Fatihah, Al-Baqarah, Ali 'Imran, Al-Kahf, Yasin, and Al-Musabbihat.
 */
export const MUTASYABIHAT_ENTRIES: MutasyabihatEntry[] = [
  {
    id: 'mut-wa-yaquluna-mata',
    judul: 'وَيَقُولُونَ مَتَىٰ هَٰذَا الْوَعْدُ (Tantangan Waktu Kiamat)',
    kategori: 'kemiripan_awal_ayat',
    ringkasanPerbedaan:
      'Ayat ini muncul di 6 surat berbeda dengan redaksi nyaris identik. Pada QS. Al-Mulk ayat 25 sama persis dengan QS. Yasin ayat 48, namun berbeda pada jawaban ayat berikutnya (قُلْ إِنَّمَا الْعِلْمُ عِنْدَ اللَّهِ).',
    kaidahPengingat:
      'Di Al-Mulk (Juz 29), setelah ayat 25 langsung diikuti قُلْ إِنَّمَا الْعِلْمُ عِنْدَ اللَّهِ. Sedangkan di Yasin ayat 48, diikuti مَا يَنْظُرُونَ إِلَّا صَيْحَةً وَاحِدَةً.',
    ayatTerkait: [
      {
        surahId: 67,
        surahName: 'Al-Mulk',
        ayahNumber: 25,
        arabicText: 'وَيَقُولُونَ مَتَىٰ هَٰذَا الْوَعْدُ إِنْ كُنْتُمْ صَادِقِينَ',
        perbedaanKata: 'Diikuti ayat 26: قُلْ إِنَّمَا الْعِلْمُ عِنْدَ اللَّهِ',
      },
      {
        surahId: 36,
        surahName: 'Yasin',
        ayahNumber: 48,
        arabicText: 'وَيَقُولُونَ مَتَىٰ هَٰذَا الْوَعْدُ إِنْ كُنْتُمْ صَادِقِينَ',
        perbedaanKata: 'Diikuti ayat 49: مَا يَنْظُرُونَ إِلَّا صَيْحَةً وَاحِدَةً',
      },
      {
        surahId: 10,
        surahName: 'Yunus',
        ayahNumber: 48,
        arabicText: 'وَيَقُولُونَ مَتَىٰ هَٰذَا الْوَعْدُ إِنْ كُنْتُمْ صَادِقِينَ',
        perbedaanKata: 'Diikuti ayat 49: قُلْ لَا أَمْلِكُ لِنَفْسِي ضَرًّا وَلَا نَفْعًا',
      },
      {
        surahId: 21,
        surahName: "Al-Anbiya'",
        ayahNumber: 38,
        arabicText: 'وَيَقُولُونَ مَتَىٰ هَٰذَا الْوَعْدُ إِنْ كُنْتُمْ صَادِقِينَ',
        perbedaanKata: 'Diikuti ayat 39: لَوْ يَعْلَمُ الَّذِينَ كَفَرُوا حِينَ لَا يَكُفُّونَ',
      },
    ],
  },
  {
    id: 'mut-sabbihisma-vs-yusabbihu',
    judul: 'سَبَّحَ / يُسَبِّحُ / سَبِّحِ (Awal Surat Al-Musabbihat & Juz 30)',
    kategori: 'kemiripan_awal_ayat',
    ringkasanPerbedaan:
      'QS. Al-A\'la (Juz 30) memakai fi\'il amar سَبِّحِ اسْمَ, Al-Hadid & Al-Hasyr & As-Saff memakai fi\'il madhi سَبَّحَ لِلَّهِ, sedangkan Al-Jumu\'ah & At-Taghabun memakai fi\'il mudhari\' يُسَبِّحُ لِلَّهِ.',
    kaidahPengingat:
      'Ingat urutan mushaf: Juz 27-28 awal (57, 59, 61) pakai سَبَّحَ (lampau), dua surat akhir Musabbihat (62, 64) pakai يُسَبِّحُ (mudhari\'), dan Juz 30 (Al-A\'la) pakai سَبِّحِ (perintah).',
    ayatTerkait: [
      {
        surahId: 87,
        surahName: "Al-A'la",
        ayahNumber: 1,
        arabicText: 'سَبِّحِ اسْمَ رَبِّكَ الْأَعْلَى',
        perbedaanKata: 'سَبِّحِ اسْمَ (perintah bertasbih)',
      },
      {
        surahId: 57,
        surahName: 'Al-Hadid',
        ayahNumber: 1,
        arabicText: 'سَبَّحَ لِلَّهِ مَا فِي السَّمَاوَاتِ وَالْأَرْضِ ۖ وَهُوَ الْعَزِيزُ الْحَكِيمُ',
        perbedaanKata: 'سَبَّحَ لِلَّهِ + وَالْأَرْضِ',
      },
      {
        surahId: 59,
        surahName: 'Al-Hasyr',
        ayahNumber: 1,
        arabicText: 'سَبَّحَ لِلَّهِ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۖ وَهُوَ الْعَزِيزُ الْحَكِيمُ',
        perbedaanKata: 'سَبَّحَ لِلَّهِ + وَمَا فِي الْأَرْضِ (ada tambahan مَا فِي)',
      },
      {
        surahId: 62,
        surahName: "Al-Jumu'ah",
        ayahNumber: 1,
        arabicText: 'يُسَبِّحُ لِلَّهِ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ الْمَلِكِ الْقُدُّوسِ الْعَزِيزِ الْحَكِيمِ',
        perbedaanKata: 'يُسَبِّحُ لِلَّهِ + الْمَلِكِ الْقُدُّوسِ',
      },
    ],
  },
  {
    id: 'mut-hal-ataka-haditsul',
    judul: 'هَلْ أَتَاكَ حَدِيثُ (Pembuka Kisah di Juz 30 & Adz-Dzariyat)',
    kategori: 'kemiripan_awal_ayat',
    ringkasanPerbedaan:
      'Redaksi هَلْ أَتَاكَ حَدِيثُ sering membuat hafalan tertukar antara An-Nazi\'at, Al-Buruj, Al-Ghasyiyah, dan Adz-Dzariyat.',
    kaidahPengingat:
      'An-Nazi\'at (مُوسَىٰ — ada kata إِذْ نَادَاهُ), Al-Buruj (الْجُنُودِ — فِرْعَوْنَ وَثَمُودَ), Al-Ghasyiyah (الْغَاشِيَةِ — pembuka surat ayat 1), Adz-Dzariyat (ضَيْفِ إِبْرَاهِيمَ).',
    ayatTerkait: [
      {
        surahId: 79,
        surahName: "An-Nazi'at",
        ayahNumber: 15,
        arabicText: 'هَلْ أَتَاكَ حَدِيثُ مُوسَىٰ',
        perbedaanKata: 'حَدِيثُ مُوسَىٰ (tanpa huruf وَ)',
      },
      {
        surahId: 85,
        surahName: 'Al-Buruj',
        ayahNumber: 17,
        arabicText: 'هَلْ أَتَاكَ حَدِيثُ الْجُنُودِ',
        perbedaanKata: 'حَدِيثُ الْجُنُودِ (ayat 17)',
      },
      {
        surahId: 88,
        surahName: 'Al-Ghasyiyah',
        ayahNumber: 1,
        arabicText: 'هَلْ أَتَاكَ حَدِيثُ الْغَاشِيَةِ',
        perbedaanKata: 'حَدِيثُ الْغَاشِيَةِ (ayat 1)',
      },
      {
        surahId: 51,
        surahName: 'Adz-Dzariyat',
        ayahNumber: 24,
        arabicText: 'هَلْ أَتَاكَ حَدِيثُ ضَيْفِ إِبْرَاهِيمَ الْمُكْرَمِينَ',
        perbedaanKata: 'حَدِيثُ ضَيْفِ إِبْرَاهِيمَ',
      },
    ],
  },
  {
    id: 'mut-idzas-samau',
    judul: 'إِذَا السَّمَاءُ انْفَطَرَتْ vs انْشَقَّتْ (Pembuka Kiamat Juz 30)',
    kategori: 'kemiripan_awal_ayat',
    ringkasanPerbedaan:
      'Tiga surat Juz 30 dibuka dengan pemandangan langit pada hari kiamat: At-Takwir (كُوِّرَتْ), Al-Infithar (انْفَطَرَتْ), dan Al-Insyiqaq (انْشَقَّتْ).',
    kaidahPengingat:
      'Al-Infithar ayat 2 pakai وَإِذَا الْكَوَاكِبُ انْتَثَرَتْ, sedangkan At-Takwir ayat 2 pakai وَإِذَا النُّجُومُ انْكَدَرَتْ, dan Al-Insyiqaq ayat 2 pakai وَأَذِنَتْ لِرَبِّهَا وَحُقَّتْ.',
    ayatTerkait: [
      {
        surahId: 82,
        surahName: 'Al-Infithar',
        ayahNumber: 1,
        arabicText: 'إِذَا السَّمَاءُ انْفَطَرَتْ',
        perbedaanKata: 'انْفَطَرَتْ → diikuti وَإِذَا الْكَوَاكِبُ انْتَثَرَتْ',
      },
      {
        surahId: 84,
        surahName: 'Al-Insyiqaq',
        ayahNumber: 1,
        arabicText: 'إِذَا السَّمَاءُ انْشَقَّتْ',
        perbedaanKata: 'انْشَقَّتْ → diikuti وَأَذِنَتْ لِرَبِّهَا وَحُقَّتْ',
      },
      {
        surahId: 81,
        surahName: 'At-Takwir',
        ayahNumber: 1,
        arabicText: 'إِذَا الشَّمْسُ كُوِّرَتْ',
        perbedaanKata: 'الشَّمْسُ كُوِّرَتْ → diikuti وَإِذَا النُّجُومُ انْكَدَرَتْ',
      },
    ],
  },
  {
    id: 'mut-wailun-yaumaidzin',
    judul: 'وَيْلٌ يَوْمَئِذٍ لِلْمُكَذِّبِينَ (Al-Mursalat vs Al-Mutaffifin)',
    kategori: 'kemiripan_akhir_ayat',
    ringkasanPerbedaan:
      'Kalimat وَيْلٌ يَوْمَئِذٍ لِلْمُكَذِّبِينَ diulang 10 kali di QS. Al-Mursalat (Juz 29) dan juga muncul 1 kali di QS. Al-Mutaffifin ayat 10 (Juz 30).',
    kaidahPengingat:
      'Di Al-Mutaffifin ayat 10 lanjutannya adalah الَّذِينَ يُكَذِّبُونَ بِيَوْمِ الدِّينِ. Di Al-Mursalat selalu menjadi penutup tiap rangkaian kisah/gambaran kiamat.',
    ayatTerkait: [
      {
        surahId: 77,
        surahName: 'Al-Mursalat',
        ayahNumber: 15,
        arabicText: 'وَيْلٌ يَوْمَئِذٍ لِلْمُكَذِّبِينَ',
        perbedaanKata: 'Berulang 10 kali di ayat 15, 19, 24, 28, 34, 37, 40, 45, 47, 49',
      },
      {
        surahId: 83,
        surahName: 'Al-Mutaffifin',
        ayahNumber: 10,
        arabicText: 'وَيْلٌ يَوْمَئِذٍ لِلْمُكَذِّبِينَ',
        perbedaanKata: 'Diikuti ayat 11: الَّذِينَ يُكَذِّبُونَ بِيَوْمِ الدِّينِ',
      },
    ],
  },
  {
    id: 'mut-fabiayyi-vs-alam-nasyrah',
    judul: 'فَاسْأَلْ / أَلَمْ نَشْرَحْ vs أَلَمْ تَرَ vs أَرَأَيْتَ (Awalan Tanya Juz 30)',
    kategori: 'kemiripan_awal_ayat',
    ringkasanPerbedaan:
      'Beberapa surat pendek di Juz 30 memiliki awalan pertanyaan retoris yang mirip bunyinya (Alam nasyrah, Alam tara, Ara\'aita).',
    kaidahPengingat:
      'Surat 94 (Asy-Syarh): أَلَمْ نَشْرَحْ, Surat 105 (Al-Fil): أَلَمْ تَرَ كَيْفَ, Surat 107 (Al-Ma\'un): أَرَأَيْتَ الَّذِي يُكَذِّبُ.',
    ayatTerkait: [
      {
        surahId: 94,
        surahName: 'Asy-Syarh',
        ayahNumber: 1,
        arabicText: 'أَلَمْ نَشْرَحْ لَكَ صَدْرَكَ',
        perbedaanKata: 'أَلَمْ نَشْرَحْ لَكَ',
      },
      {
        surahId: 105,
        surahName: 'Al-Fil',
        ayahNumber: 1,
        arabicText: 'أَلَمْ تَرَ كَيْفَ فَعَلَ رَبُّكَ بِأَصْحَابِ الْفِيلِ',
        perbedaanKata: 'أَلَمْ تَرَ كَيْفَ',
      },
      {
        surahId: 107,
        surahName: "Al-Ma'un",
        ayahNumber: 1,
        arabicText: 'أَرَأَيْتَ الَّذِي يُكَذِّبُ بِالدِّينِ',
        perbedaanKata: 'أَرَأَيْتَ الَّذِي',
      },
      {
        surahId: 96,
        surahName: "Al-'Alaq",
        ayahNumber: 9,
        arabicText: 'أَرَأَيْتَ الَّذِي يَنْهَىٰ',
        perbedaanKata: 'أَرَأَيْتَ الَّذِي يَنْهَىٰ (di tengah surat)',
      },
    ],
  },
  {
    id: 'mut-mulk-qalam-laqad-kadzdzaba',
    judul: 'وَلَقَدْ كَذَّبَ الَّذِينَ مِنْ قَبْلِهِمْ (Al-Mulk vs Ar-Ra\'d/Fathir/Al-Hajj)',
    kategori: 'perbedaan_kata_kunci',
    ringkasanPerbedaan:
      'Perhatikan penggunaan kata كَذَّبَ (tanpa ta\' ta\'nits atau jamak) dan akhirannya فَكَيفَ كَانَ نَكِيرِ di QS. Al-Mulk ayat 18 vs Al-Hajj & Fathir.',
    kaidahPengingat:
      'Di Al-Mulk ayat 18, lafaznya tunggal كَذَّبَ dan berakhir فَكَيْفَ كَانَ نَكِيرِ (tanpa ya\' di ujung dalam tulisan Utsmani).',
    ayatTerkait: [
      {
        surahId: 67,
        surahName: 'Al-Mulk',
        ayahNumber: 18,
        arabicText: 'وَلَقَدْ كَذَّبَ الَّذِينَ مِنْ قَبْلِهِمْ فَكَيْفَ كَانَ نَكِيرِ',
        perbedaanKata: 'مِنْ قَبْلِهِمْ → فَكَيْفَ كَانَ نَكِيرِ',
      },
      {
        surahId: 35,
        surahName: 'Fatir',
        ayahNumber: 26,
        arabicText: 'ثُمَّ أَخَذْتُ الَّذِينَ كَفَرُوا ۖ فَكَيْفَ كَانَ نَكِيرِ',
        perbedaanKata: 'Diawali ثُمَّ أَخَذْتُ الَّذِينَ كَفَرُوا',
      },
      {
        surahId: 22,
        surahName: 'Al-Hajj',
        ayahNumber: 44,
        arabicText: 'فَأَمْلَيْتُ لِلْكَافِرِينَ ثُمَّ أَخَذْتُهُمْ ۖ فَكَيْفَ كَانَ نَكِيرِ',
        perbedaanKata: 'Diawali فَأَمْلَيْتُ لِلْكَافِرِينَ',
      },
    ],
  },
  {
    id: 'mut-inna-lladzina-yahsyawna',
    judul: 'إِنَّ الَّذِينَ يَخْشَوْنَ رَبَّهُمْ بِالْغَيْبِ (Al-Mulk vs Fatir/Al-Anbiya)',
    kategori: 'perbedaan_kata_kunci',
    ringkasanPerbedaan:
      'Dalam Al-Mulk ayat 12 disebutkan balasan مَغْفِرَةٌ وَأَجْرٌ كَبِيرٌ, sedangkan pada ayat serupa di Al-Anbiya & Fatir susunannya berbeda.',
    kaidahPengingat:
      'Di Al-Mulk (12): يَخْشَوْنَ رَبَّهُمْ بِالْغَيْبِ → لَهُمْ مَغْفِرَةٌ وَأَجْرٌ كَبِيرٌ (ingat huruf Kaf di akhir = Kabir, cocok dengan nuansa Al-Mulk yang agung).',
    ayatTerkait: [
      {
        surahId: 67,
        surahName: 'Al-Mulk',
        ayahNumber: 12,
        arabicText: 'إِنَّ الَّذِينَ يَخْشَوْنَ رَبَّهُمْ بِالْغَيْبِ لَهُمْ مَغْفِرَةٌ وَأَجْرٌ كَبِيرٌ',
        perbedaanKata: 'يَخْشَوْنَ رَبَّهُمْ بِالْغَيْبِ → مَغْفِرَةٌ وَأَجْرٌ كَبِيرٌ',
      },
      {
        surahId: 21,
        surahName: "Al-Anbiya'",
        ayahNumber: 49,
        arabicText: 'الَّذِينَ يَخْشَوْنَ رَبَّهُمْ بِالْغَيْبِ وَهُمْ مِنَ السَّاعَةِ مُشْفِقُونَ',
        perbedaanKata: 'Tanpa إِنَّ, diakhiri وَهُمْ مِنَ السَّاعَةِ مُشْفِقُونَ',
      },
      {
        surahId: 35,
        surahName: 'Fatir',
        ayahNumber: 18,
        arabicText: 'إِنَّمَا تُنْذِرُ الَّذِينَ يَخْشَوْنَ رَبَّهُمْ بِالْغَيْبِ وَأَقَامُوا الصَّلَاةَ',
        perbedaanKata: 'إِنَّمَا تُنْذِرُ + وَأَقَامُوا الصَّلَاةَ',
      },
    ],
  },
  {
    id: 'mut-innahu-bi-dzatish-shudur',
    judul: 'إِنَّهُ عَلِيمٌ بِذَاتِ الصُّدُورِ (Al-Mulk vs Ali \'Imran / Hud / Al-Hadid)',
    kategori: 'kemiripan_akhir_ayat',
    ringkasanPerbedaan:
      'Penutup ayat عَلِيمٌ بِذَاتِ الصُّدُورِ sering bertukar awalan antara إِنَّهُ dan وَاللَّهُ.',
    kaidahPengingat:
      'Di Al-Mulk ayat 13 diawali إِنَّهُ (karena ayat sebelumnya berbunyi وَأَسِرُّوا قَوْلَكُمْ أَوِ اجْهَرُوا بِهِ), sedangkan di Ali \'Imran 119/154 & Al-Hadid 6 diawali وَاللَّهُ.',
    ayatTerkait: [
      {
        surahId: 67,
        surahName: 'Al-Mulk',
        ayahNumber: 13,
        arabicText: 'وَأَسِرُّوا قَوْلَكُمْ أَوِ اجْهَرُوا بِهِ ۖ إِنَّهُ عَلِيمٌ بِذَاتِ الصُّدُورِ',
        perbedaanKata: 'إِنَّهُ عَلِيمٌ بِذَاتِ الصُّدُورِ',
      },
      {
        surahId: 3,
        surahName: "Ali 'Imran",
        ayahNumber: 119,
        arabicText: 'قُلْ مُوتُوا بِغَيْظِكُمْ ۗ إِنَّ اللَّهَ عَلِيمٌ بِذَاتِ الصُّدُورِ',
        perbedaanKata: 'إِنَّ اللَّهَ عَلِيمٌ بِذَاتِ الصُّدُورِ',
      },
      {
        surahId: 57,
        surahName: 'Al-Hadid',
        ayahNumber: 6,
        arabicText: 'وَهُوَ عَلِيمٌ بِذَاتِ الصُّدُورِ',
        perbedaanKata: 'وَهُوَ عَلِيمٌ بِذَاتِ الصُّدُورِ',
      },
    ],
  },
  {
    id: 'mut-alaa-ya-lamu-vs-fa-ayna',
    judul: 'أَفَمَنْ يَمْشِي مُكِبًّا vs فَسَتُبْصِرُ وَيُبْصِرُونَ (Juz 29: Al-Mulk & Al-Qalam)',
    kategori: 'perbedaan_kata_kunci',
    ringkasanPerbedaan:
      'Di Juz 29, QS. Al-Qalam (setelah Al-Mulk) menguji ketelitian perubahan kata ganti dan gaya kalimat perbandingan.',
    kaidahPengingat:
      'Al-Mulk ayat 22 memakai أَفَمَنْ يَمْشِي مُكِبًّا عَلَىٰ وَجْهِهِ أَهْدَىٰ أَمَّنْ يَمْشِي سَوِيًّا, sedangkan Al-Qalam ayat 5 memakai فَاسْتَبْصِرْ? Bukan — فَسَتُبْصِرُ وَيُبْصِرُونَ بِأَيِّكُمُ الْمَفْتُونُ.',
    ayatTerkait: [
      {
        surahId: 67,
        surahName: 'Al-Mulk',
        ayahNumber: 22,
        arabicText: 'أَفَمَنْ يَمْشِي مُكِبًّا عَلَىٰ وَجْهِهِ أَهْدَىٰ أَمَّنْ يَمْشِي سَوِيًّا عَلَىٰ صِرَاطٍ مُسْتَقِيمٍ',
        perbedaanKata: 'أَفَمَنْ يَمْشِي... عَلَىٰ صِرَاطٍ مُسْتَقِيمٍ',
      },
      {
        surahId: 68,
        surahName: 'Al-Qalam',
        ayahNumber: 5,
        arabicText: 'فَسَتُبْصِرُ وَيُبْصِرُونَ',
        perbedaanKata: 'فَسَتُبْصِرُ وَيُبْصِرُونَ (ayat 5–6)',
      },
      {
        surahId: 68,
        surahName: 'Al-Qalam',
        ayahNumber: 44,
        arabicText: 'فَذَرْنِي وَمَنْ يُكَذِّبُ بِهَٰذَا الْحَدِيثِ ۖ سَنَسْتَدْرِجُهُمْ مِنْ حَيْثُ لَا يَعْلَمُونَ',
        perbedaanKata: 'Bandingkan dengan Al-Muzzammil 11: وَذَرْنِي وَالْمُكَذِّبِينَ',
      },
    ],
  },
  {
    id: 'mut-dzarnii-wal-mukadzdzibin',
    judul: 'فَذَرْنِي / وَذَرْنِي (Al-Qalam, Al-Muzzammil, Al-Muddatstsir)',
    kategori: 'kisah_serupa',
    ringkasanPerbedaan:
      'Dalam 3 surat berdekatan di Juz 29, perintah kepada Nabi untuk menyerahkan urusan para pendusta hadir dengan redaksi berbeda.',
    kaidahPengingat:
      'Al-Qalam (68): فَذَرْنِي وَمَنْ يُكَذِّبُ بِهَٰذَا الْحَدِيثِ | Al-Muzzammil (73): وَذَرْنِي وَالْمُكَذِّبِينَ أُولِي النَّعْمَةِ | Al-Muddatstsir (74): ذَرْنِي وَمَنْ خَلَقْتُ وَحِيدًا.',
    ayatTerkait: [
      {
        surahId: 68,
        surahName: 'Al-Qalam',
        ayahNumber: 44,
        arabicText: 'فَذَرْنِي وَمَنْ يُكَذِّبُ بِهَٰذَا الْحَدِيثِ',
        perbedaanKata: 'فَذَرْنِي وَمَنْ يُكَذِّبُ (pakai ف + فعل)',
      },
      {
        surahId: 73,
        surahName: 'Al-Muzzammil',
        ayahNumber: 11,
        arabicText: 'وَذَرْنِي وَالْمُكَذِّبِينَ أُولِي النَّعْمَةِ وَمَهِّلْهُمْ قَلِيلًا',
        perbedaanKata: 'وَذَرْنِي وَالْمُكَذِّبِينَ (pakai و + isim jamak)',
      },
      {
        surahId: 74,
        surahName: 'Al-Muddatstsir',
        ayahNumber: 11,
        arabicText: 'ذَرْنِي وَمَنْ خَلَقْتُ وَحِيدًا',
        perbedaanKata: 'ذَرْنِي وَمَنْ خَلَقْتُ (tanpa ف dan tanpa و)',
      },
    ],
  },
  {
    id: 'mut-nuh-ishlah-istighfar',
    judul: 'فَقُلْتُ اسْتَغْفِرُوا / أَنِ اعْبُدُوا اللَّهَ (QS. Nuh vs Hud & Al-A\'raf)',
    kategori: 'kisah_serupa',
    ringkasanPerbedaan:
      'Seruan Nabi Nuh AS di surat Nuh (Juz 29) sangat dekat dengan seruan para nabi di Hud & Al-A\'raf, namun ada perbedaan di awal kalimat.',
    kaidahPengingat:
      'Di QS. Nuh ayat 3 berurutan tiga perintah sekaligus: أَنِ اعْبُدُوا اللَّهَ وَاتَّقُوهُ وَأَطِيعُونِ.',
    ayatTerkait: [
      {
        surahId: 71,
        surahName: 'Nuh',
        ayahNumber: 3,
        arabicText: 'أَنِ اعْبُدُوا اللَّهَ وَاتَّقُوهُ وَأَطِيعُونِ',
        perbedaanKata: 'أَنِ اعْبُدُوا اللَّهَ وَاتَّقُوهُ وَأَطِيعُونِ',
      },
      {
        surahId: 11,
        surahName: 'Hud',
        ayahNumber: 2,
        arabicText: 'أَلَّا تَعْبُدُوا إِلَّا اللَّهَ ۚ إِنَّنِي لَكُمْ مِنْهُ نَذِيرٌ وَبَشِيرٌ',
        perbedaanKata: 'أَلَّا تَعْبُدُوا إِلَّا اللَّهَ',
      },
      {
        surahId: 7,
        surahName: "Al-A'raf",
        ayahNumber: 59,
        arabicText: 'اعْبُدُوا اللَّهَ مَا لَكُمْ مِنْ إِلَٰهٍ غَيْرُهُ إِنِّي أَخَافُ عَلَيْكُمْ عَذَابَ يَوْمٍ عَظِيمٍ',
        perbedaanKata: 'اعْبُدُوا اللَّهَ مَا لَكُمْ مِنْ إِلَٰهٍ غَيْرُهُ',
      },
    ],
  },
  {
    id: 'mut-baqarah-imran-alif-lam-mim',
    judul: 'ذَٰلِكَ الْكِتَابُ vs نَزَّلَ عَلَيْكَ الْكِتَابَ (Al-Baqarah vs Ali \'Imran)',
    kategori: 'kemiripan_awal_ayat',
    ringkasanPerbedaan:
      'Kedua surat panjang pertama ini sama-sama diawali الم namun ayat ke-2 dan ke-3 memiliki struktur kalimat berbeda.',
    kaidahPengingat:
      'Al-Baqarah ayat 2: ذَٰلِكَ الْكِتَابُ لَا رَيْبَ فِيهِ. Ali \'Imran ayat 2: اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ, baru ayat 3: نَزَّلَ عَلَيْكَ الْكِتَابَ.',
    ayatTerkait: [
      {
        surahId: 2,
        surahName: 'Al-Baqarah',
        ayahNumber: 2,
        arabicText: 'ذَٰلِكَ الْكِتَابُ لَا رَيْبَ ۛ فِيهِ ۛ هُدًى لِلْمُتَّقِينَ',
        perbedaanKata: 'Ayat 2 langsung ذَٰلِكَ الْكِتَابُ',
      },
      {
        surahId: 3,
        surahName: "Ali 'Imran",
        ayahNumber: 3,
        arabicText: 'نَزَّلَ عَلَيْكَ الْكِتَابَ بِالْحَقِّ مُصَدِّقًا لِمَا بَيْنَ يَدَيْهِ',
        perbedaanKata: 'Didahului ayat Kursi mini di ayat 2, lalu نَزَّلَ عَلَيْكَ الْكِتَابَ',
      },
    ],
  },
  {
    id: 'mut-baqarah-imran-qatl-anbiya',
    judul: 'وَيَقْتُلُونَ النَّبِيِّينَ بِغَيْرِ الْحَقِّ vs بِغَيْرِ حَقٍّ (Al-Baqarah vs Ali \'Imran)',
    kategori: 'perbedaan_kata_kunci',
    ringkasanPerbedaan:
      'Perbedaan tipis pada alif-lam (الْحَقِّ vs حَقٍّ) antara QS. Al-Baqarah ayat 61 dan QS. Ali \'Imran ayat 21 & 112!',
    kaidahPengingat:
      'Di Al-Baqarah 61 dan Ali \'Imran 112 pakai ال (بِغَيْرِ الْحَقِّ). Khusus di Ali \'Imran ayat 21 TANPA ال (بِغَيْرِ حَقٍّ).',
    ayatTerkait: [
      {
        surahId: 2,
        surahName: 'Al-Baqarah',
        ayahNumber: 61,
        arabicText: 'ذَٰلِكَ بِأَنَّهُمْ كَانُوا يَكْفُرُونَ بِآيَاتِ اللَّهِ وَيَقْتُلُونَ النَّبِيِّينَ بِغَيْرِ الْحَقِّ',
        perbedaanKata: 'بِغَيْرِ الْحَقِّ (dengan ال)',
      },
      {
        surahId: 3,
        surahName: "Ali 'Imran",
        ayahNumber: 21,
        arabicText: 'إِنَّ الَّذِينَ يَكْفُرُونَ بِآيَاتِ اللَّهِ وَيَقْتُلُونَ النَّبِيِّينَ بِغَيْرِ حَقٍّ',
        perbedaanKata: 'بِغَيْرِ حَقٍّ (tanpa ال)',
      },
      {
        surahId: 3,
        surahName: "Ali 'Imran",
        ayahNumber: 112,
        arabicText: 'ذَٰلِكَ بِأَنَّهُمْ كَانُوا يَكْفُرُونَ بِآيَاتِ اللَّهِ وَيَقْتُلُونَ الْأَنْبِيَاءَ بِغَيْرِ حَقٍّ',
        perbedaanKata: 'الْأَنْبِيَاءَ بِغَيْرِ حَقٍّ (jamak الْأَنْبِيَاءَ)',
      },
    ],
  },
  {
    id: 'mut-baqarah-araf-udkhulu',
    judul: 'وَإِذْ قُلْنَا ادْخُلُوا هَٰذِهِ الْقَرْيَةَ (Al-Baqarah 58 vs Al-A\'raf 161)',
    kategori: 'kisah_serupa',
    ringkasanPerbedaan:
      'Kisah perintah masuk ke negeri (Baitul Maqdis) ini hampir sama antara Al-Baqarah 58 dan Al-A\'raf 161, berbeda pada kata فَكُلُوا vs كُلُوا dan urutan رَغَدًا.',
    kaidahPengingat:
      'Di Al-Baqarah 58: فَكُلُوا مِنْهَا حَيْثُ شِئْتُمْ رَغَدًا. Di Al-A\'raf 161: وَإِذْ قِيلَ لَهُمُ اسْكُنُوا هَٰذِهِ الْقَرْيَةَ وَكُلُوا مِنْهَا حَيْثُ شِئْتُمْ (tanpa kata رَغَدًا).',
    ayatTerkait: [
      {
        surahId: 2,
        surahName: 'Al-Baqarah',
        ayahNumber: 58,
        arabicText: 'وَإِذْ قُلْنَا ادْخُلُوا هَٰذِهِ الْقَرْيَةَ فَكُلُوا مِنْهَا حَيْثُ شِئْتُمْ رَغَدًا',
        perbedaanKata: 'قُلْنَا ادْخُلُوا ... فَكُلُوا ... رَغَدًا',
      },
      {
        surahId: 7,
        surahName: "Al-A'raf",
        ayahNumber: 161,
        arabicText: 'وَإِذْ قِيلَ لَهُمُ اسْكُنُوا هَٰذِهِ الْقَرْيَةَ وَكُلُوا مِنْهَا حَيْثُ شِئْتُمْ',
        perbedaanKata: 'قِيلَ لَهُمُ اسْكُنُوا ... وَكُلُوا (tanpa رَغَدًا)',
      },
    ],
  },
  {
    id: 'mut-baqarah-araf-sujud-adam',
    judul: 'وَإِذْ قُلْنَا لِلْمَلَائِكَةِ اسْجُدُوا لِآدَمَ (7 Surat Berbeda)',
    kategori: 'kisah_serupa',
    ringkasanPerbedaan:
      'Kisah sujud malaikat kepada Adam AS dan pembangkangan Iblis hadir di 7 surat dengan perbedaan tipis pada akhir kalimat (أَبَىٰ وَاسْتَكْبَرَ vs إِلَّا إِبْلِيسَ لَمْ يَكُنْ مِنَ السَّاجِدِينَ).',
    kaidahPengingat:
      'Al-Baqarah 34: أَبَىٰ وَاسْتَكْبَرَ وَكَانَ مِنَ الْكَافِرِينَ | Al-A\'raf 11: لَمْ يَكُنْ مِنَ السَّاجِدِينَ | Al-Kahf 50: فَكَانَ مِنَ الْجِنِّ فَفَسَقَ عَنْ أَمْرِ رَبِّهِ.',
    ayatTerkait: [
      {
        surahId: 2,
        surahName: 'Al-Baqarah',
        ayahNumber: 34,
        arabicText: 'فَسَجَدُوا إِلَّا إِبْلِيسَ أَبَىٰ وَاسْتَكْبَرَ وَكَانَ مِنَ الْكَافِرِينَ',
        perbedaanKata: 'أَبَىٰ وَاسْتَكْبَرَ وَكَانَ مِنَ الْكَافِرِينَ',
      },
      {
        surahId: 7,
        surahName: "Al-A'raf",
        ayahNumber: 11,
        arabicText: 'فَسَجَدُوا إِلَّا إِبْلِيسَ لَمْ يَكُنْ مِنَ السَّاجِدِينَ',
        perbedaanKata: 'لَمْ يَكُنْ مِنَ السَّاجِدِينَ',
      },
      {
        surahId: 18,
        surahName: 'Al-Kahf',
        ayahNumber: 50,
        arabicText: 'فَسَجَدُوا إِلَّا إِبْلِيسَ كَانَ مِنَ الْجِنِّ فَفَسَقَ عَنْ أَمْرِ رَبِّهِ',
        perbedaanKata: 'كَانَ مِنَ الْجِنِّ فَفَسَقَ عَنْ أَمْرِ رَبِّهِ',
      },
      {
        surahId: 20,
        surahName: 'Taha',
        ayahNumber: 116,
        arabicText: 'فَسَجَدُوا إِلَّا إِبْلِيسَ أَبَىٰ',
        perbedaanKata: 'Cukup berhenti di أَبَىٰ',
      },
    ],
  },
  {
    id: 'mut-fatihah-yasin-shirat',
    judul: 'صِرَاطٍ مُسْتَقِيمٍ (Al-Fatihah vs Yasin & Al-Mulk)',
    kategori: 'perbedaan_kata_kunci',
    ringkasanPerbedaan:
      'Penggunaan ال (الصِّرَاطَ الْمُسْتَقِيمَ) di Al-Fatihah berbeda dengan bentuk nakirah (صِرَاطٍ مُسْتَقِيمٍ) di Yasin dan Al-Mulk.',
    kaidahPengingat:
      'Al-Fatihah ayat 6 ma\'rifat (الصِّرَاطَ الْمُسْتَقِيمَ), sedangkan Yasin ayat 4 & 61 serta Al-Mulk ayat 22 memakai nakirah (صِرَاطٍ مُسْتَقِيمٍ).',
    ayatTerkait: [
      {
        surahId: 1,
        surahName: 'Al-Fatihah',
        ayahNumber: 6,
        arabicText: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ',
        perbedaanKata: 'الصِّرَاطَ الْمُسْتَقِيمَ (memakai ال)',
      },
      {
        surahId: 36,
        surahName: 'Yasin',
        ayahNumber: 4,
        arabicText: 'عَلَىٰ صِرَاطٍ مُسْتَقِيمٍ',
        perbedaanKata: 'عَلَىٰ صِرَاطٍ مُسْتَقِيمٍ (tanpa ال)',
      },
      {
        surahId: 67,
        surahName: 'Al-Mulk',
        ayahNumber: 22,
        arabicText: 'أَمَّنْ يَمْشِي سَوِيًّا عَلَىٰ صِرَاطٍ مُسْتَقِيمٍ',
        perbedaanKata: 'عَلَىٰ صِرَاطٍ مُسْتَقِيمٍ (tanpa ال)',
      },
    ],
  },
  {
    id: 'mut-rahman-waqiah-tasbih',
    judul: 'فَبِأَيِّ آلَاءِ رَبِّكُمَا تُكَذِّبَانِ vs فَسَبِّحْ بِاسْمِ رَبِّكَ الْعَظِيمِ',
    kategori: 'kemiripan_akhir_ayat',
    ringkasanPerbedaan:
      'Pengulangan ayat kunci di Ar-Rahman dan Al-Waqi\'ah menjadi penanda struktur hafalan; waspadai posisi jeda dan transisi ayat setelahnya.',
    kaidahPengingat:
      'Di Al-Waqi\'ah ayat 74 & 96 ditutup dengan فَسَبِّحْ بِاسْمِ رَبِّكَ الْعَظِيمِ (sama dengan Al-Haqqah ayat 52!). Di Ar-Rahman, ayat 13 menjadi awal pengulangan 31 kali.',
    ayatTerkait: [
      {
        surahId: 55,
        surahName: 'Ar-Rahman',
        ayahNumber: 13,
        arabicText: 'فَبِأَيِّ آلَاءِ رَبِّكُمَا تُكَذِّبَانِ',
        perbedaanKata: 'Diulang 31 kali sepanjang QS. Ar-Rahman',
      },
      {
        surahId: 56,
        surahName: "Al-Waqi'ah",
        ayahNumber: 96,
        arabicText: 'فَسَبِّحْ بِاسْمِ رَبِّكَ الْعَظِيمِ',
        perbedaanKata: 'Penutup Al-Waqi\'ah (ayat 74 & 96)',
      },
      {
        surahId: 69,
        surahName: 'Al-Haqqah',
        ayahNumber: 52,
        arabicText: 'فَسَبِّحْ بِاسْمِ رَبِّكَ الْعَظِيمِ',
        perbedaanKata: 'Penutup Al-Haqqah (ayat 52 — identik kata demi kata)',
      },
    ],
  },
  {
    id: 'mut-kafirun-ikhlas-internal',
    judul: 'Pengulangan Internal Al-Kafirun vs Qul Huwallahu Ahad',
    kategori: 'perbedaan_kata_kunci',
    ringkasanPerbedaan:
      'Di Juz 30, QS. Al-Kafirun memiliki pengulangan ayat 3 dan 5 yang identik (وَلَا أَنْتُمْ عَابِدُونَ مَا أَعْبُدُ), berbeda dengan ayat 2 (لَا أَعْبُدُ) dan ayat 4 (وَلَا أَنَا عَابِدٌ).',
    kaidahPengingat:
      'Urutan Al-Kafirun: (2) لَا أَعْبُدُ → (3) وَلَا أَنْتُمْ عَابِدُونَ → (4) وَلَا أَنَا عَابِدٌ → (5) وَلَا أَنْتُمْ عَابِدُونَ.',
    ayatTerkait: [
      {
        surahId: 109,
        surahName: 'Al-Kafirun',
        ayahNumber: 3,
        arabicText: 'وَلَا أَنْتُمْ عَابِدُونَ مَا أَعْبُدُ',
        perbedaanKata: 'Ayat 3 & Ayat 5 sama persis (عَابِدُونَ مَا أَعْبُدُ)',
      },
      {
        surahId: 109,
        surahName: 'Al-Kafirun',
        ayahNumber: 4,
        arabicText: 'وَلَا أَنَا عَابِدٌ مَا عَبَدْتُمْ',
        perbedaanKata: 'Ayat 4: وَلَا أَنَا عَابِدٌ (isim fa\'il, berbeda dari ayat 2 لَا أَعْبُدُ)',
      },
      {
        surahId: 112,
        surahName: 'Al-Ikhlas',
        ayahNumber: 1,
        arabicText: 'قُلْ هُوَ اللَّهُ أَحَدٌ',
        perbedaanKata: 'Sama-sama diawali قُلْ di kelompok Al-Mu\'awwidzat & Al-Kafirun',
      },
    ],
  },
];
