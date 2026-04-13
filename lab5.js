class KANDNOT{
    constructor() {
        this.data = new Map();
    }
    
    solve(k, vs) {
        this.data = new Map();
        let qmc = new QuineMcCluskey(vs);
        let ic = new ImplicantChart(qmc.process(), qmc.getM1());
        let bf = ic.get();
        this.iter(k, bf, "", false);
        return this.data;
    }

    iter(k, bf, i="") {
        let Ts = bf.getMinWBF(k);
        for (let f in Ts) {
            this.iter(k, Ts[f].getInversed(), i+f);
        }
        this.data.set(i, bf.toString());
    }   
}
