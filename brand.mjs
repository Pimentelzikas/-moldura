import fs from 'fs'; import * as R from 'resedit';
const [,, i, o] = process.argv; const v = JSON.parse(fs.readFileSync('package.json')).version;
const exe = R.NtExecutable.from(fs.readFileSync(i), { ignoreCert: true }), res = R.NtExecutableResource.from(exe);
const ico = R.Data.IconFile.from(fs.readFileSync('icon.ico'));
const g = R.Resource.IconGroupEntry.fromEntries(res.entries)[0];
R.Resource.IconGroupEntry.replaceIconsForResource(res.entries, g.id, g.lang, ico.icons.map((x) => x.data));
const vi = R.Resource.VersionInfo.fromEntries(res.entries)[0]; const L = vi.getAllLanguagesForStringValues()[0];
vi.setFileVersion(v + '.0'); vi.setProductVersion(v + '.0');
// o arquivo continua se chamando Moldura.exe: atalhos, início automático e atualização dependem disso
vi.setStringValues(L, { FileDescription: 'Vitral', ProductName: 'Vitral', CompanyName: 'Vitral', OriginalFilename: 'Moldura.exe', InternalName: 'Vitral', LegalCopyright: '' });
vi.outputToResourceEntries(res.entries); res.outputResource(exe); fs.writeFileSync(o, Buffer.from(exe.generate()));
