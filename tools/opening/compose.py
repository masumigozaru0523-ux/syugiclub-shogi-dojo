# 外観（ext_a, ext_b）と館内（int）のコマをつなぎ、白飛び・暗転・シネマの帯を付けて seq/ に並べる
import cv2, numpy as np, os, glob
out='seq'; os.makedirs(out, exist_ok=True)
for f in glob.glob(out+'/*.jpg'): os.remove(f)
A=sorted(glob.glob('ext_a/*.jpg')); I=sorted(glob.glob('int/*.jpg')); Bb=sorted(glob.glob('ext_b/*.jpg'))
white=np.full((720,1280,3),255,np.uint8); black=np.zeros((720,1280,3),np.uint8); n=0
def put(img):
    global n; cv2.imwrite(f'{out}/f{n:05d}.jpg', img, [cv2.IMWRITE_JPEG_QUALITY, 95]); n+=1
def bars(img): h=58; img[:h]=0; img[-h:]=0; return img
for i,f in enumerate(A):
    im=cv2.imread(f); k=(i-(len(A)-10))/10
    if k>0: im=cv2.addWeighted(im,1-k,white,k,0)
    put(bars(im))
for i,f in enumerate(I):
    im=cv2.imread(f)
    if i<10: k=1-i/10; im=cv2.addWeighted(im,1-k,white,k,0)
    if i>=len(I)-8: k=(i-(len(I)-8))/8; im=cv2.addWeighted(im,1-k,black,k,0)
    put(bars(im))
for i,f in enumerate(Bb):
    im=cv2.imread(f)
    if i<10: k=1-i/10; im=cv2.addWeighted(im,1-k,black,k,0)
    h=int(58*max(0,1-max(0,(i-(len(Bb)-36))/36)))
    if h>0: im[:h]=0; im[-h:]=0
    put(im)
print('frames',n)
# このあと: ffmpeg -framerate 24 -i seq/f%05d.jpg -c:v libx264 -crf 26 -pix_fmt yuv420p -movflags +faststart opening.mp4
