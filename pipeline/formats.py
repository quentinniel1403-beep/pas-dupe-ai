# PAS DUPE formats v2: same 6-part skeleton (QA), four different ways of telling it.
import json, os
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','episodes')
def cam(p,l,p2,l2,fov=None):
  c={"pos":p,"look":l,"pos2":p2,"look2":l2}
  if fov: c["fov"]=fov
  return c
CAMS={
 'close':cam([-0.4,1.55,2.3],[0,1.35,0],[-0.3,1.5,1.9],[0,1.4,0]),
 'wide':cam([-1.1,1.7,3.6],[0,1.2,0],[-0.8,1.65,3.0],[0,1.25,0]),
 'med':cam([0.6,1.6,3.0],[0,1.3,0],[0.45,1.55,2.5],[0,1.35,0]),
 'low':cam([0.9,0.75,2.4],[0,1.4,0],[0.6,0.85,2.0],[0,1.45,0],34),
 'high':cam([-0.8,2.6,2.6],[0,1.1,0],[-0.5,2.3,2.2],[0,1.2,0]),
 'dutch':cam([1.3,1.3,2.2],[0,1.4,0],[1.0,1.35,1.7],[0,1.4,0],42),
 'orbit':cam([-1.6,1.5,2.4],[0,1.3,0],[1.6,1.5,2.4],[0,1.3,0]),
 'push':cam([0,1.5,3.8],[0,1.35,0],[0,1.45,1.6],[0,1.4,0]),
 'lair':cam([0.7,1.6,2.6],[0,1.4,0],[0.4,1.55,2.0],[0,1.45,0]),
 'lair2':cam([-0.9,1.2,2.4],[0,1.5,0],[-0.5,1.3,1.9],[0,1.5,0],36),
 'end':cam([0.4,1.5,3.1],[0,1.4,0],[0.35,1.55,2.6],[0,1.45,0]),
}
H=lambda pose,expr,keys=None,rot=0,pos=None: {k:v for k,v in {"pos":pos or [0,0,0],"rot":rot,"pose":pose,"expr":expr,"keys":keys}.items() if v is not None}
V=lambda pose,expr,keys=None,pos=None,rot=0.2: {k:v for k,v in {"pos":pos or [0,0,0],"rot":rot,"pose":pose,"expr":expr,"keys":keys}.items() if v is not None}
END=lambda a: f"{a} Abonne-toi à Pas Dupe pour ne plus te faire avoir !"
L=lambda sp,t: {"speaker":sp,"text":t}

def villain_scene(c, lines, ins):
  # Filou either in his lair, or right there in the hero's world (c['vworld'] = [x,z])
  if c.get('vworld'):
    x,z=c['vworld']
    return {"id":"3-piege","set":c['set'],"lines":lines,
      "camera":cam([x+1.0,1.55,z+2.4],[x+0.38,1.4,z],[x+0.75,1.5,z+1.9],[x+0.38,1.45,z]),
      "villain":V("phoneLook","sly",[{"t":0.5,"pose":"rub"}],pos=[x,0,z],rot=-0.35),
      "hero":H("phoneLook","curious",rot=0.3),"insert":ins,"sfx":[{"at":0,"name":"villain"},{"at":0.5,"name":"whoosh"}]}
  return {"id":"3-piege","set":"lair","lines":lines,"camera":CAMS[c.get('lairCam','lair')],
    "villain":V("headset" if c.get('call') else "phoneLook","sly",[{"t":0.5,"pose":"rub"}]),"insert":ins,
    "sfx":[{"at":0,"name":"villain"},{"at":0.5,"name":"whoosh"}]}

def build(c):
  f=c['format']; S=c['set']; nm=c['name']
  if f=='quiz':
    sc=[
     {"id":"1-accroche","set":S,"lines":[L("narrator",c['hook'])],"camera":CAMS['push'],"hero":H("phoneLook","curious"),
      "overlay":{"type":"quiz","question":c['quizQ'],"reveal":0.8},"sfx":[{"at":0,"name":"sting"},{"at":0.8,"name":"buzz"}]},
     {"id":"2-presentation","set":S,"lines":[L("narrator",c['pres'])],"camera":CAMS['high'],
      "hero":H("idle","happy",[{"t":0.3,"pose":"phoneLook","expr":"curious"}]),"overlay":{"type":"pov","text":c['pov'],"to":0.3},
      "insert":c['ins1'],"sfx":[{"at":0.3,"name":"ding"}]},
     villain_scene(c,[L("villain",c['villain']),L("narrator",c['trap'])],c['ins2']),
     {"id":"4-danger","set":S,"lines":[L("narrator",c['danger'])],"camera":CAMS['dutch'],"hero":H("shock","shock",[{"t":0.4,"pose":"phoneLook","expr":"suspicious"}]),
      "overlay":{"type":"stamp","text":"ARNAQUE !","to":0.45},"sfx":[{"at":0,"name":"buzz"}]},
     {"id":"5-protection","set":S,"lines":[L("narrator",c['protect'])],"camera":CAMS['med'],
      "hero":H("stop","determined",[{"t":0.7,"pose":"thumbsUp","expr":"happy"}]),"overlay":{"type":"tips","items":c['tips']},
      "sfx":[{"at":0.3,"name":"click"},{"at":0.7,"name":"success"}]},
    ]
  elif f=='rewind':
    sc=[
     {"id":"1-accroche","set":S,"lines":[L("narrator",c['hook'])],"camera":CAMS['low'],"hero":H("phoneLook","shock"),
      "overlay":{"type":"hook","text":c['hookTag']},"sfx":[{"at":0,"name":"sting"},{"at":0.1,"name":"buzz"}]},
     {"id":"2-presentation","set":S,"lines":[L("narrator",c['pres']),L("hero",c['heroBad'])],"camera":CAMS['wide'],
      "hero":H("idle","happy",[{"t":0.3,"pose":"phoneLook","expr":"happy"}]),"insert":c['ins1'],"sfx":[{"at":0.3,"name":"ding"}]},
     villain_scene(c,[L("villain",c['villain'])],c['ins2']),
     {"id":"4-danger","set":S,"lines":[L("narrator",c['danger'])],"camera":CAMS['orbit'],"hero":H("phoneLook","worried"),
      "overlays":[{"type":"rewind","to":0.45},{"type":"warn","text":c['warn'],"from":0.5,"to":0.97}],"sfx":[{"at":0,"name":"whoosh"},{"at":0.5,"name":"buzz"}]},
     {"id":"5-protection","set":S,"lines":[L("hero",c['heroGood']),L("narrator",c['protect'])],"camera":CAMS['med'],
      "hero":H("stop","determined",[{"t":0.6,"pose":"thumbsUp","expr":"happy"}]),"overlay":{"type":"tips","items":c['tips'],"from":0.3},
      "insert":{"type":"safe","from":0.0,"to":0.3,"side":"right","label":c.get('safeLabel','Bon réflexe !'),"url":c.get('safeUrl','appli officielle')},
      "sfx":[{"at":0.3,"name":"click"},{"at":0.7,"name":"success"}]},
    ]
  elif f=='signs':
    n=len(c['signs'])
    sc=[
     {"id":"1-accroche","set":S,"lines":[L("narrator",c['hook'])],"camera":CAMS['close'],"hero":H("phoneLook","suspicious"),
      "overlay":{"type":"hook","text":c['hookTag']},"sfx":[{"at":0,"name":"sting"},{"at":0.1,"name":"buzz"}]},
     {"id":"2-presentation","set":S,"lines":[L("narrator",c['pres'])],"camera":CAMS['wide'],
      "hero":H("idle","happy",[{"t":0.3,"pose":"phoneLook","expr":"curious"}]),"insert":c['ins1'],"sfx":[{"at":0.3,"name":"ding"}]},
     villain_scene(c,[L("villain",c['villain']),L("narrator",c['trap'])],c['ins2']),
     {"id":"4-danger","set":S,"lines":[L("narrator",c['danger'])],"camera":CAMS['orbit'],"hero":H("phoneLook","suspicious",[{"t":0.66,"pose":"point","expr":"determined"}]),
      "overlays":[{"type":"sign","n":i+1,"total":n,"text":t,"from":round(0.04+i*0.32,2),"to":round(0.04+(i+1)*0.32,2)} for i,t in enumerate(c['signs'])],
      "sfx":[{"at":round(0.04+i*0.32,2),"name":"pop"} for i in range(n)]},
     {"id":"5-protection","set":S,"lines":[L("narrator",c['protect'])],"camera":CAMS['low'],
      "hero":H("stop","determined",[{"t":0.7,"pose":"thumbsUp","expr":"happy"}]),"overlay":{"type":"tips","items":c['tips']},
      "sfx":[{"at":0.3,"name":"click"},{"at":0.7,"name":"success"}]},
    ]
  elif f=='dialogue':
    sc=[
     {"id":"1-accroche","set":S,"lines":[L("narrator",c['hook'])],"camera":CAMS['close'],"hero":H("phoneLook","curious"),
      "overlays":[{"type":"pov","text":c['pov']},{"type":"hook","text":c['hookTag'],"from":0.55}],"sfx":[{"at":0,"name":"ding"},{"at":0.55,"name":"sting"}]},
     {"id":"2-presentation","set":S,"lines":[L("hero",c['heroRead']),L("narrator",c['pres'])],"camera":CAMS['med'],
      "hero":H("phoneLook","happy",[{"t":0.55,"expr":"curious"}]),"insert":c['ins1'],"sfx":[{"at":0.05,"name":"ding"}]},
     villain_scene(c,[L("villain",c['villain']),L("narrator",c['trap'])],c['ins2']),
     {"id":"4-danger","set":S,"lines":[L("hero",c['heroDoubt']),L("narrator",c['danger'])],"camera":CAMS['dutch'],"hero":H("phoneLook","suspicious",[{"t":0.4,"pose":"shock","expr":"shock"}]),
      "overlay":{"type":"warn","text":c['warn'],"from":0.4,"to":0.95},"sfx":[{"at":0.4,"name":"buzz"}]},
     {"id":"5-protection","set":S,"lines":[L("hero",c['heroGood']),L("narrator",c['protect'])],"camera":CAMS['high'],
      "hero":H("stop","determined",[{"t":0.6,"pose":"thumbsUp","expr":"happy"}]),"overlay":{"type":"tips","items":c['tips'],"from":0.25},
      "sfx":[{"at":0.3,"name":"click"},{"at":0.7,"name":"success"}]},
    ]
  sc.append({"id":"6-conclusion","set":S,"lines":[L("narrator",END(c['end']))],"camera":CAMS['end'],"hero":H("wave","happy"),
    "overlay":{"type":"subscribe","from":0.4},"sfx":[{"at":0.4,"name":"pop"}]})
  if c.get('ins4'): sc[3]['insert']=c['ins4']
  d=os.path.join(ROOT,c['id']); p=os.path.join(d,'episode.json')
  old=json.load(open(p)) if os.path.exists(p) else {}
  yt=c.get('youtube') or old['youtube']   # new episode: pass c['youtube'] and c['topic']
  os.makedirs(d,exist_ok=True)
  ep={"id":c['id'],"topic":c.get('topic') or old['topic'],"hook":c['hook'],"format":f,"cast":c['cast'],"style":c['style'],"scenes":sc,"youtube":yt}
  json.dump(ep,open(p,'w'),ensure_ascii=False,indent=2)
  print('ok',c['id'],f,S)
