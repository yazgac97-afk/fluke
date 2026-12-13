"""Packages the double-clickable offline HTML edition: dist/release/Fluke-Atlas-vX.Y.Z-Offline-HTML.zip"""
import json, pathlib, zipfile
R = pathlib.Path(__file__).resolve().parents[1]
v = json.loads((R / 'package.json').read_text())['version']
out = R / 'dist' / 'release'; out.mkdir(parents=True, exist_ok=True)
z = out / f'Fluke-Atlas-v{v}-Offline-HTML.zip'
readme = f"""Fluke Atlas v{v} — offline HTML edition

TR: index.html dosyasını çift tıklayarak açın. İnternet bağlantısı, kurulum ya da hesap gerekmez.
Notlarınız bu tarayıcının yerel deposunda kalır. Windows veya Android uygulamasına taşımak için:
Notlar > Dışa aktar ile bir .json dosyası oluşturun, diğer uygulamada Notlar > İçe aktar ile açın.

EN: Double-click index.html. No internet connection, installation or account is needed.
Your notes stay in this browser's local storage. To move them to the Windows or Android app:
Notes > Export creates a .json file; open it in the other app with Notes > Import.

Fluke Atlas is an independent study tool inspired by Brian Klaas, "Fluke" (Scribner, 2024).
The book text is not included.
"""
with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as f:
    f.write(R / 'dist' / 'web' / 'index.html', f'Fluke-Atlas-v{v}/index.html')
    f.writestr(f'Fluke-Atlas-v{v}/BENIOKU-README.txt', readme)
print(z)
