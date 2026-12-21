"""Exercise only a disposable CI emulator. Never use a personal device."""
import subprocess as sp, re, time, xml.etree.ElementTree as ET
def shell(*args):
    return sp.check_output(['adb','shell',*map(str,args)], text=True).strip()
assert shell('getprop','ro.kernel.qemu') == '1'
def find(text, tap=False):
    for _ in range(5):
        time.sleep(1)
        try:
            shell('uiautomator','dump','/sdcard/ui.xml')
            nodes=list(ET.fromstring(shell('cat','/sdcard/ui.xml')).iter('node'))
        except (ET.ParseError,sp.CalledProcessError):
            continue
        labels=[n.get('text','')+' '+n.get('content-desc','') for n in nodes]
        for n,s in zip(nodes,labels):
            if text.lower() in s.lower():
                print('PASS:',text,flush=True)
                if tap:
                    x,y,a,b=map(int,re.findall(r'\d+',n.get('bounds')))
                    shell('input','tap',(a+x)//2,(b+y)//2)
                return
    print(shell('logcat','-b','crash','-d')[-1300:])
    raise AssertionError((text,locals().get('labels',[])[:35]))
find('Young Achievers')
find('Parent Corner',True)
find('Young Achievers')
print('Guest still active without lock')
pin='764290'
assert 'set to' in shell('locksettings','set-pin',pin).lower()
find('Parent Corner',True)
time.sleep(2)
shell('input','text',pin)
shell('input','keyevent',66)
find('Slower narration')
find('Family feedback',True)
find('Adults only')
find('Share')
find('Lock ',True)
find('Young Achievers')
