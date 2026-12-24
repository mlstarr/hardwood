cd /home/claude/nba
for it in $(seq 1 $1); do
python3 data/build2.py >/dev/null && python3 data/build3.py >/dev/null && node test/cal.js $((it+10)) $2 | head -5 | cut -c1-420 | grep -v "off by"
python3 - <<P
import json,os
S=json.load(open('data/shift.json')) if os.path.exists('data/shift.json') else {}
for t,o,d,ro,rd in json.load(open('/tmp/cal.json')):
    so,sd=S.get(t,[0,0]);c=lambda x:max(-2.4,min(2.4,x))
    S[t]=[round(c(so+.75*(ro*${KO:-.70}-o)),2),round(c(sd-.85*(rd*${KD:-.74}-d)),2)]
mo=sum(v[0] for v in S.values())/30;md=sum(v[1] for v in S.values())/30
S={k:[v[0]-mo,v[1]-md] for k,v in S.items()};json.dump(S,open('data/shift.json','w'))
P
done
cat data/shift.json
