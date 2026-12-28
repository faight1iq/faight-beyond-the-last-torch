"""5LJW-2 Krampus Hollow layout fix (2026-12-28). Clears doorways and halls, removes props cut off by walls and half-drawn props.
Run from a work folder holding krh.png (shipped map), base_map.png and b03.png (base map with the new Switch Gallery and doors)."""
import cv2,numpy as np,json
D='/home/claude/faight-beyond-the-last-torch/dev/dungeon/krh/'
BOX=[
 [2484,3480,2545,3632,"1: chain hanging in the open passage to the Switch Gallery"],[3288,3505,3362,3642,"1: bells hanging in the Coal Store doorway"],[3222,3903,3362,3932,"1: snow ledge across the kennel doorway"],[2955,3828,3152,3920,"1: spilled basket in the kennel doorway"],
 [3282,3802,3352,3900,"1: barrel in the kennel doorway"],
 [3612,3515,3740,3682,"2: bell rack in the doorway"],[3612,3185,3722,3268,"2: candles with no stand"],
 [3345,4201,3640,4335,"4: baskets cut by the north wall, beside the doorway"],[3940,4202,4445,4335,"4: branches and barrel cut by the north wall"],[4380,4880,4478,5020,"4: ring and chain hanging in the doorway"],[3081,4275,3092,5310,"4: wall strip"],[4452,4201,4479,4760,"4: wall strip"],
 [1681,1752,1768,2012,"5: bell rack in the Ledger Room doorway"],[1686,1628,1845,1752,"5: basket in the Ledger Room doorway"],[2365,1540,2520,1792,"5: trunk and switches in the Colonnade doorway"],[2435,1752,2520,1990,"5: bell rack in the Colonnade doorway"],
 [2225,5440,2345,5625,"6: candles with no stand"],[2468,5415,2520,5515,"6: sliver at the wall"],
 [1212,3772,1306,3884,"7: bucket in the doorway"],[1248,3856,1382,4035,"7: brazier in the doorway"],
 [4761,4790,4852,5078,"8: bell chains in the kennel doorway"],[4766,4730,4848,4812,"8: box of bells in the kennel doorway"],
 [2801,1632,2882,1790,"9: switches in the Stocking Hall doorway"],[3872,1605,3921,1690,"9: hook cut by the wall"],[3272,1020,3356,1100,"13: loose bells in the gateway"],
 [281,1485,352,2168,"10: shelves cut in half by the west wall"],[352,1690,395,1870,"10: chain behind the cut shelves"],[281,2150,592,2241,"10: basket and shelf cut by the south wall"],
 [1040,4762,1399,5010,"11: rack in the Toy Pyre passage (moved right)"],
 [5860,5600,5881,5888,"12: wall strip"],[5860,6150,5881,6222,"12: wall strip"],
 [562,5975,665,6140,"14: half a candle stand"]]
def sprite(img,b,x0,y0,x1,y1,thr=45):
    p=img[y0:y1,x0:x1]; d=cv2.absdiff(p,b[y0:y1,x0:x1]).sum(2); m=(d>thr).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((11,11),np.uint8))
    n,l,st,_=cv2.connectedComponentsWithStats(m); keep=np.isin(l,[i for i in range(1,n) if st[i,4]>900]).astype(np.uint8)
    # fill holes
    inv=1-keep; n2,l2,s2,_=cv2.connectedComponentsWithStats(inv); edge=set(np.r_[l2[0],l2[-1],l2[:,0],l2[:,-1]]); keep|=(~np.isin(l2,list(edge))).astype(np.uint8)
    return p.copy(),cv2.GaussianBlur(keep.astype(np.float32),(5,5),0)
def put(a,p,m,x,y):
    h,w=m.shape; r=a[y:y+h,x:x+w]; sh=cv2.GaussianBlur(cv2.copyMakeBorder(m,0,0,0,0,cv2.BORDER_CONSTANT),(31,31),0)[...,None]*.45*(1-m[...,None]); r[:]=(r*(1-sh)).astype(np.uint8); r[:]=(r*(1-m[...,None])+p*m[...,None]).astype(np.uint8)
if __name__=='__main__':
    a=cv2.imread('krh.png'); b=cv2.imread('base_map.png'); src=a.copy()
    rack=sprite(src,b,1048,4790,1300,4985); shelf=sprite(src,b,418,1404,625,1518)
    for x0,y0,x1,y1,w in BOX: a[y0:y1,x0:x1]=b[y0:y1,x0:x1]
    put(a,*rack,1128,4790)
    p,m=[np.ascontiguousarray(np.rot90(v)) for v in shelf]
    for y in (1530,1990): put(a,p,m,284,y)
    try:
        g=cv2.imread('b03.png'); a[2801:4200,1681:2240]=g[2801:4200,1681:2240]; p,m=sprite(g,b,1900,2930,2062,3440); a[2930:3440,1900:2062]=b[2930:3440,1900:2062]; k=.62; h,w=m.shape; q=(int(w*k),int(h*k)); put(a,cv2.resize(p,q,interpolation=cv2.INTER_AREA),cv2.resize(m,q,interpolation=cv2.INTER_AREA),1856,2990)
    except TypeError: pass
    cv2.imwrite('final.png',a); json.dump(BOX,open(D+'cleanup.json','w'),indent=1)
