class KORNOT{
    constructor() {
        this.data = new Map();
    }
    
    solve(k, vs) {
        this.data = new Map();
        vs.inverseSet();
        let qmc = new QuineMcCluskey(vs);
        let ic = new ImplicantChart(qmc.process(), qmc.getM1());
        let bf = ic.get();
        this.iter(k, bf, "", false);
        return this.data;
    }

    iter(k, bf, i="", inv = true) {
        let ibf = null
        if (inv) {
            ibf = bf.getInversed();
        } else {
            ibf = bf;
        }
        let Ts = ibf.getMinWBF(k);
        for (let f in Ts) {
            this.iter(k, Ts[f], i+f);
        }
        this.data.set(i, bf.toString() + " -> " + ibf.toString());
    }   
}
