"""5LK5-1 art cleanup (2026-12-27): removes props cut off by walls, seam scraps and a second drawn staircase; mirrors four half-hidden props back to whole. Boxes also in cleanup-<floor>.json. Run from a work folder holding <floor>.png and b-<floor>/base_map.png."""
import cv2,numpy as np,json
D='/home/claude/faight-beyond-the-last-torch/dev/dungeon/mmm/'
BOX={
'ground':[
 [3720,2052,3802,2150,"loose chain end"],[3770,3335,3813,3368,"scrap"],[3835,3335,3885,3368,"scrap"],[3800,3595,3850,3638,"scrap"],
 [2520,4763,2606,5880,"cut-off sideboards, north arm west wall"],[3026,4763,3081,5880,"cut-off sideboards, north arm east wall"],
 [2560,5905,2640,5932,"seam remnant"],[2975,5905,3012,5936,"seam remnant"],[3855,5955,3921,6385,"cabinet cut by the east wall"],
 [4200,6115,4256,6441,"scullery shelf cut by the west wall"],[5570,6140,5601,6441,"slivers on the scullery east wall"],
 [3765,7150,3930,7281,"chain cut at a window edge"],[2560,6690,2690,6760,"stray lines"],[3740,5925,3840,5965,"specks"],[5095,6865,5165,6930,"specks"],[5360,6880,5425,6935,"specks"],
 [3975,6718,4019,6905,"half a chair beside the sideboard"],[840,3405,896,3845,"props cut by the west wall"],[2180,3420,2241,3855,"props cut by the east wall"],
 [3780,2840,3921,3150,"writing desk cut by the east wall"],[3805,2585,3921,2830,"round table cut by the east wall"]],
'upper':[
 [2520,4028,3066,4199,"second staircase drawn above the real one"],[2520,3360,3480,3400,"slivers along the north wall"],[2520,4761,2604,5560,"shelves cut by the west wall"],
 [3852,4585,3921,5372,"shelves cut by the east wall"],[3850,3845,3921,3930,"half a box"],[3360,6412,3388,6540,"sliver"],[3903,6398,3921,6525,"sliver"],
 [3360,7075,3408,7281,"scraps in the corner"],[3866,7075,3921,7281,"scraps in the corner"],[1012,4345,1080,4440,"specks"],[862,4385,915,4430,"specks"],
 [2095,5135,2170,5230,"lone candle on the floor"],[2090,6010,2145,6135,"specks"],[2160,5965,2200,6015,"specks"],[2140,6430,2185,6515,"specks"],[2190,6570,2220,6605,"specks"],
 [842,5045,1200,7200,"scuffed seams in the gallery floor"],[842,7190,1232,7281,"crate cut by the south wall"],
 [840,2780,1045,3024,"candelabrum mixed with the cut dresser"],[3828,4585,3853,4960,"shelf shadow"],[840,2592,1036,2800,"dresser cut by the west wall"],[840,2030,975,2246,"drawers cut by the west wall"]],
'attic':[
 [2460,3362,2514,4758,"seam strip where the garret partition was"],[3898,5715,3921,5780,"grey scrap"],[3898,6035,3921,6100,"grey scrap"],[1220,6422,1632,6440,"white strip"],
 [840,6785,882,6995,"cloth cut by the west wall"],[840,7105,912,7281,"vase cut by the west wall"],[4728,6960,4760,7118,"board beside the door"],[4520,6745,4565,6805,"specks"],[2752,6770,2800,6835,"specks"]],
'basement':[
 [840,5362,908,6202,"racks and a cabinet cut by the west wall"],[840,6400,898,6490,"scraps"],[1402,7050,1470,7262,"barrel cut by the stairs"],
 [2520,6200,2644,7212,"props cut by the vault's west wall"],[2520,7200,2716,7281,"chest cut by the wall"],[2735,7250,2890,7281,"crate top cut by the south wall"],
 [4075,7240,4190,7281,"crate top cut by the south wall"],[3872,7200,4042,7281,"strongbox cut by the south wall"],[4722,5880,4768,6092,"scraps of ivy"],[4745,6092,4772,6310,"seam line"]]}
# symmetric props half hidden by the entrance hall's east wall: rebuilt whole by mirroring, moved into the room  [x0,y0,axis_x,y1]
MIR=[[3836,1680,3899,2045,"grandfather clock"],[3818,2195,3919,2570,"bookcase"],[3808,3345,3899,3640,"candle table"],[3856,3640,3919,3815,"vase"]]
out={}
for f in BOX:
    a=cv2.imread(f'{f}.png');b=cv2.imread(f'b-{f}/base_map.png')
    if f=='ground':
        src=a.copy(); a[1680:2580,3800:3921]=b[1680:2580,3800:3921]; a[2580:3640,3775:3921]=b[2580:3640,3775:3921]; a[3640:3812,3850:3921]=b[3640:3812,3850:3921]
        for x0,y0,ax,y1,why in MIR:
            half=src[y0:y1,x0:ax]; hb=b[y0:y1,x0:ax]
            d=cv2.absdiff(half,hb).sum(2).astype(np.float32); m=(d>75).astype(np.uint8)
            m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((15,15),np.uint8)); n,l,st,_=cv2.connectedComponentsWithStats(m); k=1+np.argmax(st[1:,4]); m=cv2.dilate((l==k).astype(np.uint8),np.ones((9,9),np.uint8)).astype(np.float32); m=cv2.GaussianBlur(m,(11,11),0)
            full=np.concatenate([half,half[:,::-1]],1); mm=np.concatenate([m,m[:,::-1]],1)[...,None]
            w=full.shape[1]; X=3914-w
            a[y0:y1,X:X+w]=(a[y0:y1,X:X+w]*(1-mm)+full*mm).astype(np.uint8)
    for x0,y0,x1,y1,why in BOX[f]:
        if f=='ground' and x0 in(3780,3805): continue
        a[y0:y1,x0:x1]=b[y0:y1,x0:x1]
    cv2.imwrite(f'c-{f}.png',a)
    json.dump(BOX[f],open(D+f'cleanup-{f}.json','w'),indent=1)
def crop(f,x0,y0,x1,y1,n,s):
    im=cv2.imread(f'c-{f}.png')[y0:y1,x0:x1]; cv2.imwrite(n+'.jpg',cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_AREA),[1,88])
crop('ground',2480,1640,4000,4000,'g_n',.5); crop('ground',800,2400,5660,7320,'g_all',.33)
crop('upper',800,1640,4000,7320,'u_all',.3); crop('attic',800,3300,5000,7320,'a_all',.36); crop('basement',800,5000,5660,7320,'b_all',.33)

crop('ground',3300,1640,4000,4000,'z1',.8); crop('attic',2300,3340,2700,4800,'z2',.8); crop('upper',800,2500,1300,3100,'z3',1)
