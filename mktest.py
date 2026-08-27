html = open('index.html', encoding='utf-8').read()
inject = '<script src="test-drive.js"></script>\n</body>'
open('test-ka.html', 'w', encoding='utf-8').write(html.replace('</body>', inject))
print('ok')