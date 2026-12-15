import { KabupatenKota, Kecamatan, Kelurahan, Puskesmas } from '../types/dbd';

export const PROVINSI_JABAR = {
  code: '32',
  name: 'Provinsi Jawa Barat',
};

export const INITIAL_KABUPATEN_KOTA: KabupatenKota[] = [
  { id: 'kab-3205', code: '3205', name: 'Kabupaten Garut', type: 'Kabupaten', population: 0 },
];

type VillageSeedTuple = [name: string, jenis: 'Desa' | 'Kelurahan'];
type DistrictSeedTuple = [
  kecCodeSuffix: string,
  kecName: string,
  kecPopulation: number,
  villages: VillageSeedTuple[],
];

// Data Resmi Kementerian Dalam Negeri (Kemendagri) / Disdukcapil Kabupaten Garut:
// 42 Kecamatan, 21 Kelurahan, 421 Desa (Total: 442 Desa/Kelurahan)
const JABAR_EXPANSION_TREE: Record<string, DistrictSeedTuple[]> = {
  '3205': [
    // 01. Garut Kota (11 Kelurahan, 0 Desa)
    ['01', 'Garut Kota', 132400, [
      ['Cimuncang', 'Kelurahan'],
      ['Ciwalen', 'Kelurahan'],
      ['Kota Kulon', 'Kelurahan'],
      ['Kota Wetan', 'Kelurahan'],
      ['Margawati', 'Kelurahan'],
      ['Muara Sanding', 'Kelurahan'],
      ['Pakuwon', 'Kelurahan'],
      ['Paminggir', 'Kelurahan'],
      ['Regol', 'Kelurahan'],
      ['Sukamantri', 'Kelurahan'],
      ['Sukanegla', 'Kelurahan'],
    ]],

    // 02. Karangpawitan (4 Kelurahan, 16 Desa)
    ['02', 'Karangpawitan', 142800, [
      ['Karangmulya', 'Kelurahan'],
      ['Lebakjaya', 'Kelurahan'],
      ['Lengkongjaya', 'Kelurahan'],
      ['Suci Kaler', 'Kelurahan'],
      ['Cimurah', 'Desa'],
      ['Godog', 'Desa'],
      ['Jatisari', 'Desa'],
      ['Karangpawitan', 'Desa'],
      ['Karangsari', 'Desa'],
      ['Lebakagung', 'Desa'],
      ['Mekarsari', 'Desa'],
      ['Sindanggalih', 'Desa'],
      ['Sindanglaya', 'Desa'],
      ['Sindangpalay', 'Desa'],
      ['Situgede', 'Desa'],
      ['Situjaya', 'Desa'],
      ['Situsaeur', 'Desa'],
      ['Situsari', 'Desa'],
      ['Suci', 'Desa'],
      ['Tanjungsari', 'Desa'],
    ]],

    // 03. Wanaraja (9 Desa)
    ['03', 'Wanaraja', 49800, [
      ['Cinunuk', 'Desa'],
      ['Sindangmekar', 'Desa'],
      ['Sindangprabu', 'Desa'],
      ['Sindangratu', 'Desa'],
      ['Sukamenak', 'Desa'],
      ['Wanajaya', 'Desa'],
      ['Wanamekar', 'Desa'],
      ['Wanaraja', 'Desa'],
      ['Wanasari', 'Desa'],
    ]],

    // 04. Tarogong Kaler (1 Kelurahan, 12 Desa)
    ['04', 'Tarogong Kaler', 98600, [
      ['Pananjung', 'Kelurahan'],
      ['Cimanganten', 'Desa'],
      ['Jati', 'Desa'],
      ['Langensari', 'Desa'],
      ['Mekarjaya', 'Desa'],
      ['Mekarwangi', 'Desa'],
      ['Panjiwangi', 'Desa'],
      ['Pasawahan', 'Desa'],
      ['Rancabango', 'Desa'],
      ['Sirnajaya', 'Desa'],
      ['Sukajadi', 'Desa'],
      ['Sukawangi', 'Desa'],
      ['Tanjungkamuning', 'Desa'],
    ]],

    // 05. Tarogong Kidul (5 Kelurahan, 7 Desa)
    ['05', 'Tarogong Kidul', 119200, [
      ['Jayawaras', 'Kelurahan'],
      ['Pataruman', 'Kelurahan'],
      ['Sukagalih', 'Kelurahan'],
      ['Sukakarya', 'Kelurahan'],
      ['Tarogong', 'Kelurahan'],
      ['Cibunar', 'Desa'],
      ['Haurpanggung', 'Desa'],
      ['Jayaraga', 'Desa'],
      ['Kersamenak', 'Desa'],
      ['Mekargalih', 'Desa'],
      ['Sukabakti', 'Desa'],
      ['Sukajaya', 'Desa'],
    ]],

    // 06. Banyuresmi (15 Desa)
    ['06', 'Banyuresmi', 94600, [
      ['Bagendit', 'Desa'],
      ['Banyuresmi', 'Desa'],
      ['Binakarya', 'Desa'],
      ['Cimareme', 'Desa'],
      ['Cipicung', 'Desa'],
      ['Dangdeur', 'Desa'],
      ['Karyamukti', 'Desa'],
      ['Karyasari', 'Desa'],
      ['Pamekarsari', 'Desa'],
      ['Sukakarya', 'Desa'],
      ['Sukalaksana', 'Desa'],
      ['Sukamukti', 'Desa'],
      ['Sukaraja', 'Desa'],
      ['Sukaratu', 'Desa'],
      ['Sukasenang', 'Desa'],
    ]],

    // 07. Samarang (13 Desa)
    ['07', 'Samarang', 81400, [
      ['Cintaasih', 'Desa'],
      ['Cintakarya', 'Desa'],
      ['Cintarakyat', 'Desa'],
      ['Cintarasa', 'Desa'],
      ['Cisarua', 'Desa'],
      ['Parakan', 'Desa'],
      ['Samarang', 'Desa'],
      ['Sirnasari', 'Desa'],
      ['Sukakarya', 'Desa'],
      ['Sukalaksana', 'Desa'],
      ['Sukarasa', 'Desa'],
      ['Tanjunganom', 'Desa'],
      ['Tanjungkarya', 'Desa'],
    ]],

    // 08. Pasirwangi (12 Desa)
    ['08', 'Pasirwangi', 68200, [
      ['Barusari', 'Desa'],
      ['Karyamekar', 'Desa'],
      ['Padaasih', 'Desa'],
      ['Padaawas', 'Desa'],
      ['Padamukti', 'Desa'],
      ['Padamulya', 'Desa'],
      ['Padasuka', 'Desa'],
      ['Pasirkiamis', 'Desa'],
      ['Pasirwangi', 'Desa'],
      ['Sarimukti', 'Desa'],
      ['Sirnajaya', 'Desa'],
      ['Talaga', 'Desa'],
    ]],

    // 09. Leles (12 Desa)
    ['09', 'Leles', 87400, [
      ['Cangkuang', 'Desa'],
      ['Ciburial', 'Desa'],
      ['Cipancar', 'Desa'],
      ['Dano', 'Desa'],
      ['Haruman', 'Desa'],
      ['Jangkurang', 'Desa'],
      ['Kandangmukti', 'Desa'],
      ['Leles', 'Desa'],
      ['Lembang', 'Desa'],
      ['Margaluyu', 'Desa'],
      ['Salamnunggal', 'Desa'],
      ['Sukarame', 'Desa'],
    ]],

    // 10. Kadungora (14 Desa)
    ['10', 'Kadungora', 93800, [
      ['Cikembulan', 'Desa'],
      ['Cisaat', 'Desa'],
      ['Gandamekar', 'Desa'],
      ['Harumansari', 'Desa'],
      ['Hegarsari', 'Desa'],
      ['Kadungora', 'Desa'],
      ['Karangmulya', 'Desa'],
      ['Karangtengah', 'Desa'],
      ['Mandalasari', 'Desa'],
      ['Mekarbakti', 'Desa'],
      ['Neglasari', 'Desa'],
      ['Rancasalak', 'Desa'],
      ['Talagasari', 'Desa'],
      ['Tanggulun', 'Desa'],
    ]],

    // 11. Leuwigoong (8 Desa)
    ['11', 'Leuwigoong', 47600, [
      ['Dungusiku', 'Desa'],
      ['Karanganyar', 'Desa'],
      ['Karangsari', 'Desa'],
      ['Leuwigoong', 'Desa'],
      ['Margacinta', 'Desa'],
      ['Margahayu', 'Desa'],
      ['Sindangsari', 'Desa'],
      ['Tambaksari', 'Desa'],
    ]],

    // 12. Cibatu (11 Desa)
    ['12', 'Cibatu', 75400, [
      ['Cibatu', 'Desa'],
      ['Cibunar', 'Desa'],
      ['Girimukti', 'Desa'],
      ['Karyamukti', 'Desa'],
      ['Keresek', 'Desa'],
      ['Kertajaya', 'Desa'],
      ['Mekarsari', 'Desa'],
      ['Padasuka', 'Desa'],
      ['Sindangsuka', 'Desa'],
      ['Sukalilah', 'Desa'],
      ['Wanakerta', 'Desa'],
    ]],

    // 13. Kersamanah (6 Desa)
    ['13', 'Kersamanah', 40200, [
      ['Girijaya', 'Desa'],
      ['Kersamanah', 'Desa'],
      ['Mekarraya', 'Desa'],
      ['Nanjungjaya', 'Desa'],
      ['Sukamaju', 'Desa'],
      ['Sukamerang', 'Desa'],
    ]],

    // 14. Malangbong (24 Desa)
    ['14', 'Malangbong', 132600, [
      ['Barudua', 'Desa'],
      ['Bunisari', 'Desa'],
      ['Campaka', 'Desa'],
      ['Cibunar', 'Desa'],
      ['Cihaurkuning', 'Desa'],
      ['Cikarang', 'Desa'],
      ['Cilampuyang', 'Desa'],
      ['Cinagara', 'Desa'],
      ['Cisitu', 'Desa'],
      ['Citeras', 'Desa'],
      ['Girimakmur', 'Desa'],
      ['Karangmulya', 'Desa'],
      ['Kutanagara', 'Desa'],
      ['Lewobaru', 'Desa'],
      ['Malangbong', 'Desa'],
      ['Mekarasih', 'Desa'],
      ['Mekarmulya', 'Desa'],
      ['Sakawayang', 'Desa'],
      ['Sanding', 'Desa'],
      ['Sekarwangi', 'Desa'],
      ['Sukajaya', 'Desa'],
      ['Sukamanah', 'Desa'],
      ['Sukarasa', 'Desa'],
      ['Sukaratu', 'Desa'],
    ]],

    // 15. Sukawening (11 Desa)
    ['15', 'Sukawening', 58400, [
      ['Maripari', 'Desa'],
      ['Mekar Hurip', 'Desa'],
      ['Mekarluyu', 'Desa'],
      ['Mekarwangi', 'Desa'],
      ['Pasanggrahan', 'Desa'],
      ['Sudalarang', 'Desa'],
      ['Sukahaji', 'Desa'],
      ['Sukaluyu', 'Desa'],
      ['Sukamukti', 'Desa'],
      ['Sukasono', 'Desa'],
      ['Sukawening', 'Desa'],
    ]],

    // 16. Karangtengah (4 Desa)
    ['16', 'Karangtengah', 18900, [
      ['Caringin', 'Desa'],
      ['Cinta', 'Desa'],
      ['Cintamanik', 'Desa'],
      ['Sindanggalih', 'Desa'],
    ]],

    // 17. Bayongbong (18 Desa)
    ['17', 'Bayongbong', 105200, [
      ['Banjarsari', 'Desa'],
      ['Bayongbong', 'Desa'],
      ['Ciburuy', 'Desa'],
      ['Ciela', 'Desa'],
      ['Cikedokan', 'Desa'],
      ['Cinisti', 'Desa'],
      ['Hegarmanah', 'Desa'],
      ['Karyajaya', 'Desa'],
      ['Mekarjaya', 'Desa'],
      ['Mekarsari', 'Desa'],
      ['Mulyasari', 'Desa'],
      ['Pamalayan', 'Desa'],
      ['Panembong', 'Desa'],
      ['Selakuray', 'Desa'],
      ['Sirnagalih', 'Desa'],
      ['Sukamanah', 'Desa'],
      ['Sukarame', 'Desa'],
      ['Sukasenang', 'Desa'],
    ]],

    // 18. Cigedug (5 Desa)
    ['18', 'Cigedug', 44100, [
      ['Barusuda', 'Desa'],
      ['Cigedug', 'Desa'],
      ['Cintanagara', 'Desa'],
      ['Sindangsari', 'Desa'],
      ['Sukahurip', 'Desa'],
    ]],

    // 19. Cilawu (18 Desa)
    ['19', 'Cilawu', 110400, [
      ['Cilawu', 'Desa'],
      ['Dangiang', 'Desa'],
      ['Dawungsari', 'Desa'],
      ['Dayeuhmanggung', 'Desa'],
      ['Desakolot', 'Desa'],
      ['Karyamekar', 'Desa'],
      ['Mangkurakyat', 'Desa'],
      ['Margalaksana', 'Desa'],
      ['Mekarmukti', 'Desa'],
      ['Mekarsari', 'Desa'],
      ['Ngamplang', 'Desa'],
      ['Ngamplangsari', 'Desa'],
      ['Pasanggrahan', 'Desa'],
      ['Sukahati', 'Desa'],
      ['Sukamaju', 'Desa'],
      ['Sukamukti', 'Desa'],
      ['Sukamurni', 'Desa'],
      ['Sukatani', 'Desa'],
    ]],

    // 20. Cisurupan (17 Desa)
    ['20', 'Cisurupan', 102800, [
      ['Balewangi', 'Desa'],
      ['Cidatar', 'Desa'],
      ['Cintaasih', 'Desa'],
      ['Cipaganti', 'Desa'],
      ['Cisero', 'Desa'],
      ['Cisurupan', 'Desa'],
      ['Kramatwangi', 'Desa'],
      ['Pakuwon', 'Desa'],
      ['Pamulihan', 'Desa'],
      ['Pangauban', 'Desa'],
      ['Simpangsari', 'Desa'],
      ['Sirnagalih', 'Desa'],
      ['Sirnajaya', 'Desa'],
      ['Situsari', 'Desa'],
      ['Sukatani', 'Desa'],
      ['Sukawangi', 'Desa'],
      ['Tambakbaya', 'Desa'],
    ]],

    // 21. Sukaresmi (7 Desa)
    ['21', 'Sukaresmi', 41600, [
      ['Cintadamai', 'Desa'],
      ['Mekarjaya', 'Desa'],
      ['Padamukti', 'Desa'],
      ['Sukajaya', 'Desa'],
      ['Sukalilah', 'Desa'],
      ['Sukamulya', 'Desa'],
      ['Sukaresmi', 'Desa'],
    ]],

    // 22. Cikajang (12 Desa)
    ['22', 'Cikajang', 88200, [
      ['Cibodas', 'Desa'],
      ['Cikajang', 'Desa'],
      ['Cikandang', 'Desa'],
      ['Cipangramatan', 'Desa'],
      ['Giriawas', 'Desa'],
      ['Girijaya', 'Desa'],
      ['Kramatwangi', 'Desa'],
      ['Margamulya', 'Desa'],
      ['Mekarjaya', 'Desa'],
      ['Mekarsari', 'Desa'],
      ['Padasuka', 'Desa'],
      ['Simpang', 'Desa'],
    ]],

    // 23. Banjarwangi (11 Desa)
    ['23', 'Banjarwangi', 59600, [
      ['Banjarwangi', 'Desa'],
      ['Bojong', 'Desa'],
      ['Dangiang', 'Desa'],
      ['Jayabakti', 'Desa'],
      ['Kadongdong', 'Desa'],
      ['Mulyajaya', 'Desa'],
      ['Padahurip', 'Desa'],
      ['Talagajaya', 'Desa'],
      ['Talagasari', 'Desa'],
      ['Tanjungjaya', 'Desa'],
      ['Wangunjaya', 'Desa'],
    ]],

    // 24. Singajaya (9 Desa)
    ['24', 'Singajaya', 48800, [
      ['Cigintung', 'Desa'],
      ['Ciudian', 'Desa'],
      ['Girimukti', 'Desa'],
      ['Karangagung', 'Desa'],
      ['Mekartani', 'Desa'],
      ['Pancasura', 'Desa'],
      ['Singajaya', 'Desa'],
      ['Sukamulya', 'Desa'],
      ['Sukawangi', 'Desa'],
    ]],

    // 25. Cihurip (4 Desa)
    ['25', 'Cihurip', 19800, [
      ['Cihurip', 'Desa'],
      ['Cisangkal', 'Desa'],
      ['Jayamukti', 'Desa'],
      ['Mekarwangi', 'Desa'],
    ]],

    // 26. Peundeuy (6 Desa)
    ['26', 'Peundeuy', 25600, [
      ['Pangrumasan', 'Desa'],
      ['Peundeuy', 'Desa'],
      ['Purwajaya', 'Desa'],
      ['Saribakti', 'Desa'],
      ['Sukanagara', 'Desa'],
      ['Toblong', 'Desa'],
    ]],

    // 27. Pameungpeuk (8 Desa)
    ['27', 'Pameungpeuk', 44200, [
      ['Bojong', 'Desa'],
      ['Bojong Kidul', 'Desa'],
      ['Jatimulya', 'Desa'],
      ['Mancagahar', 'Desa'],
      ['Mandalakasih', 'Desa'],
      ['Paas', 'Desa'],
      ['Pameungpeuk', 'Desa'],
      ['Sirnabakti', 'Desa'],
    ]],

    // 28. Cisompet (11 Desa)
    ['28', 'Cisompet', 54800, [
      ['Cihaurkuning', 'Desa'],
      ['Cikondang', 'Desa'],
      ['Cisompet', 'Desa'],
      ['Depok', 'Desa'],
      ['Jatisari', 'Desa'],
      ['Margamulya', 'Desa'],
      ['Neglasari', 'Desa'],
      ['Panyindangan', 'Desa'],
      ['Sindangsari', 'Desa'],
      ['Sukamukti', 'Desa'],
      ['Sukanagara', 'Desa'],
    ]],

    // 29. Cibalong (11 Desa)
    ['29', 'Cibalong', 46400, [
      ['Cigaronggong', 'Desa'],
      ['Karyamukti', 'Desa'],
      ['Karyasari', 'Desa'],
      ['Maroko', 'Desa'],
      ['Mekarmukti', 'Desa'],
      ['Mekarsari', 'Desa'],
      ['Mekarwangi', 'Desa'],
      ['Najaten', 'Desa'],
      ['Sagara', 'Desa'],
      ['Sancang', 'Desa'],
      ['Simpang', 'Desa'],
    ]],

    // 30. Cikelet (11 Desa)
    ['30', 'Cikelet', 45200, [
      ['Awassagara', 'Desa'],
      ['Cigadog', 'Desa'],
      ['Cijambe', 'Desa'],
      ['Cikelet', 'Desa'],
      ['Ciroyom', 'Desa'],
      ['Girimukti', 'Desa'],
      ['Karangsari', 'Desa'],
      ['Kertamukti', 'Desa'],
      ['Linggamanik', 'Desa'],
      ['Pamalayan', 'Desa'],
      ['Tipar', 'Desa'],
    ]],

    // 31. Bungbulang (13 Desa)
    ['31', 'Bungbulang', 61200, [
      ['Bojong', 'Desa'],
      ['Bungbulang', 'Desa'],
      ['Cihikeu', 'Desa'],
      ['Gunamekar', 'Desa'],
      ['Gunung Jampang', 'Desa'],
      ['Hanjuang', 'Desa'],
      ['Hegarmanah', 'Desa'],
      ['Margalaksana', 'Desa'],
      ['Mekarbakti', 'Desa'],
      ['Mekarjaya', 'Desa'],
      ['Sinarjaya', 'Desa'],
      ['Tegallega', 'Desa'],
      ['Wangunjaya', 'Desa'],
    ]],

    // 32. Mekarmukti (5 Desa)
    ['32', 'Mekarmukti', 18400, [
      ['Cijayana', 'Desa'],
      ['Jayabaya', 'Desa'],
      ['Karangwangi', 'Desa'],
      ['Mekarmukti', 'Desa'],
      ['Mekarsari', 'Desa'],
    ]],

    // 33. Pakenjeng (13 Desa)
    ['33', 'Pakenjeng', 71800, [
      ['Depok', 'Desa'],
      ['Jatiwangi', 'Desa'],
      ['Jayamekar', 'Desa'],
      ['Karangsari', 'Desa'],
      ['Neglasari', 'Desa'],
      ['Panyindangan', 'Desa'],
      ['Pasirlangu', 'Desa'],
      ['Sukamulya', 'Desa'],
      ['Talagawangi', 'Desa'],
      ['Tanjungjaya', 'Desa'],
      ['Tanjungmulya', 'Desa'],
      ['Tegalgede', 'Desa'],
      ['Wangunjaya', 'Desa'],
    ]],

    // 34. Pamulihan (5 Desa)
    ['34', 'Pamulihan', 19400, [
      ['Garumukti', 'Desa'],
      ['Linggarjati', 'Desa'],
      ['Pakenjeng', 'Desa'],
      ['Pananjung', 'Desa'],
      ['Panawa', 'Desa'],
    ]],

    // 35. Cisewu (9 Desa)
    ['35', 'Cisewu', 35200, [
      ['Cikarang', 'Desa'],
      ['Cisewu', 'Desa'],
      ['Girimukti', 'Desa'],
      ['Karangsewu', 'Desa'],
      ['Mekarsewu', 'Desa'],
      ['Nyalindung', 'Desa'],
      ['Pamalayan', 'Desa'],
      ['Panggalih', 'Desa'],
      ['Sukajaya', 'Desa'],
    ]],

    // 36. Caringin (6 Desa)
    ['36', 'Caringin', 32400, [
      ['Caringin', 'Desa'],
      ['Cimahi', 'Desa'],
      ['Indralayang', 'Desa'],
      ['Purbayani', 'Desa'],
      ['Samuderajaya', 'Desa'],
      ['Sukarame', 'Desa'],
    ]],

    // 37. Talegong (7 Desa)
    ['37', 'Talegong', 30200, [
      ['Mekarmukti', 'Desa'],
      ['Mekarmulya', 'Desa'],
      ['Mekarwangi', 'Desa'],
      ['Selaawi', 'Desa'],
      ['Sukalaksana', 'Desa'],
      ['Sukamaju', 'Desa'],
      ['Sukamulya', 'Desa'],
    ]],

    // 38. Balubur Limbangan (14 Desa)
    ['38', 'Balubur Limbangan', 81600, [
      ['Cigagade', 'Desa'],
      ['Cijolang', 'Desa'],
      ['Ciwangi', 'Desa'],
      ['Dunguswiru', 'Desa'],
      ['Galihpakuwon', 'Desa'],
      ['Limbangan Barat', 'Desa'],
      ['Limbangan Tengah', 'Desa'],
      ['Limbangan Timur', 'Desa'],
      ['Neglasari', 'Desa'],
      ['Pangeureunan', 'Desa'],
      ['Pasirwaru', 'Desa'],
      ['Simpen Kaler', 'Desa'],
      ['Simpen Kidul', 'Desa'],
      ['Surabaya', 'Desa'],
    ]],

    // 39. Selaawi (7 Desa)
    ['39', 'Selaawi', 42800, [
      ['Cigawir', 'Desa'],
      ['Cirapuhan', 'Desa'],
      ['Mekarsari', 'Desa'],
      ['Pelitaasih', 'Desa'],
      ['Putrajawa', 'Desa'],
      ['Samida', 'Desa'],
      ['Selaawi', 'Desa'],
    ]],

    // 40. Cibiuk (5 Desa)
    ['40', 'Cibiuk', 35600, [
      ['Cibiuk Kaler', 'Desa'],
      ['Cibiuk Kidul', 'Desa'],
      ['Cipareuan', 'Desa'],
      ['Lingkungpasir', 'Desa'],
      ['Majasari', 'Desa'],
    ]],

    // 41. Pangatikan (8 Desa)
    ['41', 'Pangatikan', 42400, [
      ['Babakan Loa', 'Desa'],
      ['Cihuni', 'Desa'],
      ['Cimaragas', 'Desa'],
      ['Citangtu', 'Desa'],
      ['Karangsari', 'Desa'],
      ['Sukahurip', 'Desa'],
      ['Sukamulya', 'Desa'],
      ['Sukarasa', 'Desa'],
    ]],

    // 42. Sucinaraja (7 Desa)
    ['42', 'Sucinaraja', 30100, [
      ['Cigadog', 'Desa'],
      ['Linggamukti', 'Desa'],
      ['Sadang', 'Desa'],
      ['Sukalaksana', 'Desa'],
      ['Sukaratu', 'Desa'],
      ['Tegalpanjang', 'Desa'],
      ['Tenjonagara', 'Desa'],
    ]],
  ],
};

type GarutPkmSeedTuple = [
  kodeKemenkes: string,
  name: string,
  kecSuffix: string,
  kategori: 'Rawat Inap (DTP)' | 'Non Rawat Inap',
  address: string,
];

// 67 Puskesmas Resmi Kabupaten Garut sesuai Kode Registrasi Kemenkes RI (1030607..1030671, 1033659, 1033660)
const GARUT_67_PUSKESMAS_SEED: GarutPkmSeedTuple[] = [
  ['1030607', 'Puskesmas Cisewu (DTP)', '35', 'Rawat Inap (DTP)', 'Jl. Raya Cisewu No. 1, Desa Cisewu, Kec. Cisewu, Kab. Garut'],
  ['1030608', 'Puskesmas Sukarame', '36', 'Non Rawat Inap', 'Jl. Raya Rancabuaya, Desa Purbayani, Kec. Caringin, Kab. Garut'],
  ['1030609', 'Puskesmas Talegong', '37', 'Non Rawat Inap', 'Jl. Raya Talegong No. 16, Desa Sukamulya, Kec. Talegong, Kab. Garut'],
  ['1030610', 'Puskesmas Bungbulang (DTP)', '31', 'Rawat Inap (DTP)', 'Jl. Raya Bungbulang No. 64, Desa Bungbulang, Kec. Bungbulang, Kab. Garut'],
  ['1030611', 'Puskesmas Mekarmukti', '32', 'Non Rawat Inap', 'Jl. Raya Mekarmukti, Desa Cijayana, Kec. Mekarmukti, Kab. Garut'],
  ['1030612', 'Puskesmas Pamulihan', '34', 'Non Rawat Inap', 'Jl. Raya Pamulihan No. 9, Desa Pakenjeng, Kec. Pamulihan, Kab. Garut'],
  ['1030613', 'Puskesmas Cisandaan', '34', 'Non Rawat Inap', 'Jl. Raya Bungbulang KM 68, Desa Pananjung, Kec. Pamulihan, Kab. Garut'],
  ['1030614', 'Puskesmas Sindangratu (DTP)', '33', 'Rawat Inap (DTP)', 'Jl. Raya Pakenjeng No. 21, Desa Jatiwangi, Kec. Pakenjeng, Kab. Garut'],
  ['1030615', 'Puskesmas Cikelet (DTP)', '30', 'Rawat Inap (DTP)', 'Jl. Raya Cikelet No. 38, Desa Cikelet, Kec. Cikelet, Kab. Garut'],
  ['1030616', 'Puskesmas Cimari', '30', 'Non Rawat Inap', 'Jl. Raya Pameungpeuk–Cikajang, Desa Cigadog, Kec. Cikelet, Kab. Garut'],
  ['1030617', 'Puskesmas Pameungpeuk (DTP)', '27', 'Rawat Inap (DTP)', 'Jl. Raya Cilauteureun No. 20, Desa Mandalakasih, Kec. Pameungpeuk, Kab. Garut'],
  ['1030618', 'Puskesmas Cibalong', '29', 'Non Rawat Inap', 'Jl. Raya Selatan KM 84, Desa Karyasari, Kec. Cibalong, Kab. Garut'],
  ['1030619', 'Puskesmas Maroko', '29', 'Non Rawat Inap', 'Jl. Raya Maroko, Desa Maroko, Kec. Cibalong, Kab. Garut'],
  ['1030620', 'Puskesmas Cisompet', '28', 'Non Rawat Inap', 'Jl. Raya Cisompet No. 54, Desa Cisompet, Kec. Cisompet, Kab. Garut'],
  ['1030621', 'Puskesmas Peundeuy', '26', 'Non Rawat Inap', 'Jl. Raya Peundeuy No. 11, Desa Peundeuy, Kec. Peundeuy, Kab. Garut'],
  ['1030622', 'Puskesmas Singajaya (DTP)', '24', 'Rawat Inap (DTP)', 'Jl. Raya Singajaya No. 45, Desa Singajaya, Kec. Singajaya, Kab. Garut'],
  ['1030623', 'Puskesmas Cihurip', '25', 'Non Rawat Inap', 'Jl. Raya Cihurip No. 7, Desa Cihurip, Kec. Cihurip, Kab. Garut'],
  ['1030624', 'Puskesmas Cikajang (DTP)', '22', 'Rawat Inap (DTP)', 'Jl. Raya Cikajang No. 82, Desa Cikajang, Kec. Cikajang, Kab. Garut'],
  ['1030625', 'Puskesmas Banjarwangi', '23', 'Non Rawat Inap', 'Jl. Raya Banjarwangi No. 19, Desa Banjarwangi, Kec. Banjarwangi, Kab. Garut'],
  ['1030626', 'Puskesmas Cilawu (DTP)', '19', 'Rawat Inap (DTP)', 'Jl. Raya Garut–Tasikmalaya KM 8, Desa Cilawu, Kec. Cilawu, Kab. Garut'],
  ['1030627', 'Puskesmas Bojongloa', '19', 'Non Rawat Inap', 'Jl. Raya Tasikmalaya KM 12, Desa Mangkurakyat, Kec. Cilawu, Kab. Garut'],
  ['1030628', 'Puskesmas Bayongbong (DTP)', '17', 'Rawat Inap (DTP)', 'Jl. Raya Bayongbong No. 114, Desa Bayongbong, Kec. Bayongbong, Kab. Garut'],
  ['1030629', 'Puskesmas Cilimus', '17', 'Non Rawat Inap', 'Jl. Raya Cikajang–Bayongbong, Desa Sirnagalih, Kec. Bayongbong, Kab. Garut'],
  ['1030630', 'Puskesmas Sukahurip', '18', 'Non Rawat Inap', 'Jl. Raya Cigedug KM 3, Desa Sukahurip, Kec. Cigedug, Kab. Garut'],
  ['1030631', 'Puskesmas Cisurupan (DTP)', '20', 'Rawat Inap (DTP)', 'Jl. Raya Cisurupan No. 27, Desa Cisurupan, Kec. Cisurupan, Kab. Garut'],
  ['1030632', 'Puskesmas Pakuwon', '20', 'Non Rawat Inap', 'Jl. Raya Cisurupan, Desa Pakuwon, Kec. Cisurupan, Kab. Garut'],
  ['1030633', 'Puskesmas Sukamulya', '21', 'Non Rawat Inap', 'Jl. Raya Sukaresmi No. 10, Desa Sukamulya, Kec. Sukaresmi, Kab. Garut'],
  ['1030634', 'Puskesmas Samarang (DTP)', '07', 'Rawat Inap (DTP)', 'Jl. Raya Samarang No. 98, Desa Samarang, Kec. Samarang, Kab. Garut'],
  ['1030635', 'Puskesmas Sukakarya', '07', 'Non Rawat Inap', 'Jl. Raya Kamojang No. 12, Desa Sukakarya, Kec. Samarang, Kab. Garut'],
  ['1030636', 'Puskesmas Padaawas', '08', 'Non Rawat Inap', 'Jl. Raya Pasirwangi No. 45, Desa Padaawas, Kec. Pasirwangi, Kab. Garut'],
  ['1030637', 'Puskesmas Gadog', '08', 'Non Rawat Inap', 'Jl. Raya Pasirwangi KM 5, Desa Karyamekar, Kec. Pasirwangi, Kab. Garut'],
  ['1030638', 'Puskesmas Haurpanggung', '05', 'Non Rawat Inap', 'Jl. Guntur Melati No. 36, Desa Haurpanggung, Kec. Tarogong Kidul, Kab. Garut'],
  ['1030639', 'Puskesmas Kersamenak', '05', 'Non Rawat Inap', 'Jl. Merdeka No. 128, Kel. Kersamenak, Kec. Tarogong Kidul, Kab. Garut'],
  ['1030640', 'Puskesmas Pembangunan', '05', 'Non Rawat Inap', 'Jl. Pembangunan No. 180, Kel. Sukagalih, Kec. Tarogong Kidul, Kab. Garut'],
  ['1030641', 'Puskesmas Tarogong (DTP)', '04', 'Rawat Inap (DTP)', 'Jl. Raya Suherman No. 3, Desa Cimanganten, Kec. Tarogong Kaler, Kab. Garut'],
  ['1030642', 'Puskesmas Cipanas', '04', 'Non Rawat Inap', 'Jl. Raya Cipanas No. 32, Desa Rancabango, Kec. Tarogong Kaler, Kab. Garut'],
  ['1030643', 'Puskesmas Mekarwangi', '04', 'Non Rawat Inap', 'Jl. Mekarwangi No. 14, Desa Mekarwangi, Kec. Tarogong Kaler, Kab. Garut'],
  ['1030644', 'Puskesmas Siliwangi', '01', 'Non Rawat Inap', 'Jl. Siliwangi No. 13, Kel. Pakuwon, Kec. Garut Kota, Kab. Garut'],
  ['1030645', 'Puskesmas Guntur', '01', 'Non Rawat Inap', 'Jl. Guntur No. 173, Kel. Ciwalen, Kec. Garut Kota, Kab. Garut'],
  ['1030646', 'Puskesmas Pasundan', '01', 'Non Rawat Inap', 'Jl. Pasundan No. 104, Kel. Kota Kulon, Kec. Garut Kota, Kab. Garut'],
  ['1030647', 'Puskesmas Karangpawitan', '02', 'Non Rawat Inap', 'Jl. Raya Karangpawitan No. 25, Desa Sindanglaya, Kec. Karangpawitan, Kab. Garut'],
  ['1030648', 'Puskesmas Karangmulya', '02', 'Non Rawat Inap', 'Jl. Raya Karangmulya, Desa Karangmulya, Kec. Karangpawitan, Kab. Garut'],
  ['1030649', 'Puskesmas Cempaka', '02', 'Non Rawat Inap', 'Jl. Cempaka No. 12, Kel. Lebakjaya, Kec. Karangpawitan, Kab. Garut'],
  ['1030650', 'Puskesmas Wanaraja (DTP)', '03', 'Rawat Inap (DTP)', 'Jl. Raya Wanaraja No. 262, Desa Wanaraja, Kec. Wanaraja, Kab. Garut'],
  ['1030651', 'Puskesmas Garawangsa (DTP)', '42', 'Rawat Inap (DTP)', 'Jl. Pataruman No. 164, Desa Sukaratu, Kec. Sucinaraja, Kab. Garut'],
  ['1030652', 'Puskesmas Cimaragas', '41', 'Non Rawat Inap', 'Jl. Raya Cimaragas No. 40, Desa Cimaragas, Kec. Pangatikan, Kab. Garut'],
  ['1030653', 'Puskesmas Sukawening (DTP)', '15', 'Rawat Inap (DTP)', 'Jl. Raya Sukawening No. 18, Desa Sukawening, Kec. Sukawening, Kab. Garut'],
  ['1030654', 'Puskesmas Sukamukti', '15', 'Non Rawat Inap', 'Jl. Raya Sukamukti, Desa Sukamukti, Kec. Sukawening, Kab. Garut'],
  ['1030655', 'Puskesmas Maripari', '15', 'Non Rawat Inap', 'Jl. Raya Maripari, Desa Maripari, Kec. Sukawening, Kab. Garut'],
  ['1030656', 'Puskesmas Karangtengah', '16', 'Non Rawat Inap', 'Jl. Raya Cinta No. 15, Desa Cinta, Kec. Karangtengah, Kab. Garut'],
  ['1030657', 'Puskesmas Sukasenang', '06', 'Non Rawat Inap', 'Jl. Raya Banyuresmi KM 10, Desa Sukasenang, Kec. Banyuresmi, Kab. Garut'],
  ['1030658', 'Puskesmas Bagendit', '06', 'Non Rawat Inap', 'Jl. KH. Hasan Arif, Desa Bagendit, Kec. Banyuresmi, Kab. Garut'],
  ['1030659', 'Puskesmas Sukaraja', '06', 'Non Rawat Inap', 'Jl. Raya Sukaraja No. 45, Desa Sukaraja, Kec. Banyuresmi, Kab. Garut'],
  ['1030660', 'Puskesmas Leles (DTP)', '09', 'Rawat Inap (DTP)', 'Jl. Raya Leles No. 120, Desa Leles, Kec. Leles, Kab. Garut'],
  ['1030661', 'Puskesmas Lembang', '09', 'Non Rawat Inap', 'Jl. Raya Lembang, Desa Lembang, Kec. Leles, Kab. Garut'],
  ['1030662', 'Puskesmas Leuwigoong', '11', 'Non Rawat Inap', 'Jl. Raya Leuwigoong No. 88, Desa Leuwigoong, Kec. Leuwigoong, Kab. Garut'],
  ['1030663', 'Puskesmas Cibatu (DTP)', '12', 'Rawat Inap (DTP)', 'Jl. Raya Cibatu No. 72, Desa Cibatu, Kec. Cibatu, Kab. Garut'],
  ['1030664', 'Puskesmas Sukamerang', '13', 'Non Rawat Inap', 'Jl. Raya Bandung–Tasikmalaya KM 42, Desa Sukamerang, Kec. Kersamanah, Kab. Garut'],
  ['1030665', 'Puskesmas Cibiuk', '40', 'Non Rawat Inap', 'Jl. Raya Cibiuk No. 34, Desa Cibiuk Kidul, Kec. Cibiuk, Kab. Garut'],
  ['1030666', 'Puskesmas Rancasalak', '10', 'Non Rawat Inap', 'Jl. Raya Rancasalak No. 55, Desa Rancasalak, Kec. Kadungora, Kab. Garut'],
  ['1030667', 'Puskesmas Kadungora', '10', 'Non Rawat Inap', 'Jl. Raya Kadungora No. 142, Desa Kadungora, Kec. Kadungora, Kab. Garut'],
  ['1030668', 'Puskesmas Balubur Limbangan (DTP)', '38', 'Rawat Inap (DTP)', 'Jl. Raya Limbangan Timur No. 95, Desa Limbangan Tengah, Kec. Balubur Limbangan, Kab. Garut'],
  ['1030669', 'Puskesmas Selaawi', '39', 'Non Rawat Inap', 'Jl. Raya Selaawi No. 12, Desa Selaawi, Kec. Selaawi, Kab. Garut'],
  ['1030670', 'Puskesmas Malangbong (DTP)', '14', 'Rawat Inap (DTP)', 'Jl. Raya Malangbong No. 101, Desa Malangbong, Kec. Malangbong, Kab. Garut'],
  ['1030671', 'Puskesmas Citeras', '14', 'Non Rawat Inap', 'Jl. Raya Citeras, Desa Citeras, Kec. Malangbong, Kab. Garut'],
  ['1033659', 'Puskesmas Karangsari', '11', 'Non Rawat Inap', 'Jl. Sadang Gentong No. 1, Desa Karangsari, Kec. Leuwigoong, Kab. Garut'],
  ['1033660', 'Puskesmas Tegalgede', '33', 'Non Rawat Inap', 'Kp. Kibodasrea RT 04/RW 01, Desa Tegalgede, Kec. Pakenjeng, Kab. Garut'],
];

const GARUT_67_PUSKESMAS: Puskesmas[] = GARUT_67_PUSKESMAS_SEED.map(
  ([kodeKemenkes, name, kecSuffix, kategori, address]) => ({
    id: `pkm-garut-${kodeKemenkes}`,
    code: kodeKemenkes,
    kodeKemenkes,
    name,
    kabupatenKotaId: 'kab-3205',
    kecamatanId: `kec-3205${kecSuffix}`,
    address,
    kepalaPuskesmas: `Kepala ${name}`,
    kategori,
    phone: '-',
    emailUnit: `pkm.${kodeKemenkes}@garutkab.go.id`,
    facilityType: 'puskesmas',
  })
);

type GarutRsSeedTuple = [
  kodeRs: string,
  name: string,
  kecSuffix: string,
  kategori: string,
  address: string,
];

const GARUT_RS_SEED: GarutRsSeedTuple[] = [
  ['3205013', 'RSUD dr. Slamet Garut', '05', 'Rumah Sakit Umum Daerah', 'Jl. Rumah Sakit No. 12, Kel. Sukakarya, Kec. Tarogong Kidul, Kab. Garut'],
  ['3205024', 'RSUD Pameungpeuk Garut', '27', 'Rumah Sakit Umum Daerah', 'Jl. Miramareu No. 114, Desa Sirnabakti, Kec. Pameungpeuk, Kab. Garut'],
  ['3205026', 'RSUD Malangbong Garut', '14', 'Rumah Sakit Umum Daerah', 'Jl. Raya Malangbong–Ciawi KM 2, Desa Sakawayang, Kec. Malangbong, Kab. Garut'],
  ['3205014', 'RS Tk. IV Guntur Garut', '01', 'Rumah Sakit Umum', 'Jl. Bratayudha No. 101, Kel. Regol, Kec. Garut Kota, Kab. Garut'],
  ['3205023', 'RS Intan Husada Garut', '04', 'Rumah Sakit Swasta', 'Jl. Mayor Suherman No. 72, Desa Tarogong, Kec. Tarogong Kaler, Kab. Garut'],
  ['3205021', 'RSU Nurhayati Garut', '04', 'Rumah Sakit Swasta', 'Jl. Jend. Sudirman No. 6, Kel. Suci Kaler / Tarogong, Kab. Garut'],
  ['3205025', 'RSU Medina Garut', '03', 'Rumah Sakit Swasta', 'Jl. Raya Wanaraja KM 4, Desa Cinunuk, Kec. Wanaraja, Kab. Garut'],
  ['3205027', 'RSU Annisa Queen Garut', '02', 'Rumah Sakit Swasta', 'Jl. Jend. Sudirman No. 125, Kec. Karangpawitan, Kab. Garut'],
];

const GARUT_RS_LIST: Puskesmas[] = GARUT_RS_SEED.map(
  ([kodeRs, name, kecSuffix, kategori, address]) => ({
    id: `rs-garut-${kodeRs}`,
    code: kodeRs,
    kodeKemenkes: kodeRs,
    name,
    kabupatenKotaId: 'kab-3205',
    kecamatanId: `kec-3205${kecSuffix}`,
    address,
    kepalaPuskesmas: `Direktur ${name}`,
    kategori,
    phone: '-',
    emailUnit: `rs.${kodeRs}@garutkab.go.id`,
    facilityType: 'rs_klinik',
  })
);

function buildExpandedJabarMaster() {
  const kecamatanList: Kecamatan[] = [];
  const puskesmasList: Puskesmas[] = [...GARUT_67_PUSKESMAS, ...GARUT_RS_LIST];
  const kelurahanList: Kelurahan[] = [];

  Object.entries(JABAR_EXPANSION_TREE).forEach(([kabCode, districts]) => {
    const kabId = `kab-${kabCode}`;

    districts.forEach(([kecSuffix, kecName, _kecPop, villages]) => {
      const kecCode = `${kabCode}${kecSuffix}`;
      const kecId = `kec-${kecCode}`;

      kecamatanList.push({
        id: kecId,
        code: kecCode,
        name: kecName,
        kabupatenKotaId: kabId,
        population: 0,
      });

      villages.forEach(([vName, vJenis], vIdx) => {
        const typeDigit = vJenis === 'Kelurahan' ? '1' : '2';
        const vCode = `${kecCode}${typeDigit}${String(vIdx + 1).padStart(3, '0')}`;
        kelurahanList.push({
          id: `kel-${vCode}`,
          code: vCode,
          name: vName,
          jenis: vJenis,
          kabupatenKotaId: kabId,
          kecamatanId: kecId,
          puskesmasId: '',
          population: 0,
          sasaran: 0,
        });
      });
    });
  });

  return {
    kecamatanList,
    puskesmasList,
    kelurahanList,
  };
}

const built = buildExpandedJabarMaster();

export const INITIAL_KECAMATAN: Kecamatan[] = built.kecamatanList;
export const INITIAL_PUSKESMAS: Puskesmas[] = built.puskesmasList;
export const INITIAL_KELURAHAN: Kelurahan[] = built.kelurahanList;
