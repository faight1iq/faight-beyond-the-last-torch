# 5LKC-1: lights at every drawn flame (seen on the candles.py sheet) and hand-placed tokens. Run after scenedata.py.
import json,os
p=os.path.dirname(os.path.abspath(__file__))+'/scene.json'; s=json.load(open(p))
C=[(5105,372,7),(5258,377,7),(1764,1444,13),(3001,1444,13),(3007,2007,13),(2148,2614,13),(2607,2616,13),(3524,6288,2),(4044,6295,2)]
s['lights']=[dict(x=x,y=y,color="#ffb861",dim=15,bright=5,room=r,role="candle") for x,y,r in C]
s['lights']+=[dict(x=x,y=y,color="#ffd9a0",dim=15,bright=5,room=3,role="lamp") for x,y in[(3501,3592),(4061,3592),(4059,3917),(3503,3918)]]
s['lights']+=[dict(x=3395,y=5510,color="#ffb861",dim=10,bright=5,room=1,role="lamp"),dict(x=1890,y=5135,color="#ff7a2a",dim=30,bright=10,room=10,role="furnace")]
P={(8,"pendulum-brute"):[(3710,2040)],(8,"hour-hand"):[(3560,2200),(4000,2200)],(10,"bell-ringer"):[(2560,5000),(2660,5150),(2600,5700),(2100,5740)],(13,"the-old-year"):[(2060,2210)],(13,"sand-shade"):[(2560,1960),(2480,1480)]}
for k,v in P.items():
    for t,(x,y) in zip([t for t in s['tokens'] if (t['room'],t['slug'])==k],v): t['x'],t['y']=x,y
json.dump(s,open(p,'w')); print(len(s['tokens']),'tokens',len(s['lights']),'lights',len(s['traps']),'traps')
