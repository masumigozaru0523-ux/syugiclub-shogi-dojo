# 使い方: python3 comp.py ny|day
import cv2,subprocess,sys,numpy as np
k=sys.argv[1]; s='' if k=='ny' else '_'; F='/tmp/ny/f/'
seq=[('a',180),('lobby'+s,120),('hall'+s,30)]+[(n,30) for n in 'chess casino slots amuse arena metro turf'.split()]+[('sky',60),('z',150)]
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s','1280x720','-r','24','-i','-','-i','/home/claude/snd/out/opening.wav','-t','31.25','-af','volume=0.8dB,alimiter=limit=0.84:level=false,afade=t=out:st=29.6:d=1.6','-c:v','libx264','-crf','28','-maxrate','1700k','-bufsize','3400k','-preset','slow','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','hqdn3d=2:1.5:3:3,scale=out_color_matrix=bt709','-c:a','aac','-b:a','112k','-movflags','+faststart',f'/tmp/ny/{k}.mp4'],stdin=subprocess.PIPE)
white=np.full((720,1280,3),(236,246,255),np.uint8); n=0
for d,N in seq:
    for i in range(N):
        im=cv2.imread(f'{F}{d}/{i:04d}.jpg'); assert im is not None,(d,i)
        if im.shape!=(720,1280,3): im=cv2.resize(im,(1280,720),interpolation=cv2.INTER_AREA if im.shape[0]>720 else cv2.INTER_CUBIC)
        if n<16: im=cv2.convertScaleAbs(im,alpha=(n+1)/17)
        if d.startswith('lobby') and i<9: a=1-(i+1)/10; im=cv2.addWeighted(im,1-a,white,a,0)
        if d=='z' and i<5: a=.5*(1-(i+1)/6); im=cv2.addWeighted(im,1-a,white,a,0)
        p.stdin.write(im.tobytes()); n+=1
p.stdin.close(); assert p.wait()==0; print(k,n)
