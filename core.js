const defaultVarNamesLet = ["x", "y", "z", "w", "p", "q", "k", "l", "m", "n"];
const defaultVarNamesX = ["x1", "x2", "x3", "x4", "x5", "x6", "x7", "x8"];

class BooleanFunction {
    constructor () {
        this.vars = new Map();    
        this.data = new Array();
    }

    registerVar(name) {
        this.vars.set(name, new Var(name));
        return this.getVar(name);
    }

    getVar(name) {
        return this.vars.get(name);
    }

    getVars() {
        return Array.from(this.vars.keys());
    }

    reVar(name){
        if (!this.vars.has(name)) {
            return this.registerVar(name);
        } else {
            return this.getVar(name);
        }
    }


    parseString(datastr) {
        this.resetBF();
        datastr = datastr.trim();
        let data = new Array();
        let last_idx = 0;
        let i = 0
        for (i = 0; i < datastr.length; i++){
            if ("!&V()".includes(datastr[i])) {
                let name = datastr.substring(last_idx, i);
                if (name != "") {
                    data.push(this.reVar(name));
                }
                last_idx = i+1;
                data.push(datastr[i]);
            }
        }
        let name = datastr.substring(last_idx, i);
        if (name != "") {
            data.push(this.reVar(name));
        }

        while (true){
            let braces = new Array();
            let sub = new Map();
            let insc = 0;
            for (let i = 0; i < data.length; i++){
                switch (data[i]) {
                    case "(":
                        braces.push(i);
                        insc++;
                        break;
                    case ")":
                        if (!sub.has(insc)){
                            sub.set(insc, new Map());
                        }
                        let k = braces.pop();
                        sub.get(insc).set(k, i);
                        insc--;
                        break;
                }
                
            }
            if (sub.size <= 0) {
                break;
            }
            let mxnesting = Math.max(...(sub.keys()));
            let snest = sub.get(mxnesting).keys().next().value
            let fnest = sub.get(mxnesting).get(snest)
            sub.get(mxnesting).delete(snest)
            let subdata = new Array();
            for (let i = snest+1; i < fnest; i++){
                subdata.push(data[i])
            }
            //console.log(data);
            //console.log(subdata.copyWithin());
            subdata = this.parseSubData(subdata);
            //console.log(subdata);
            data.splice(snest, fnest-snest+1, ...(subdata));
        }
        data = this.parseSubData(data)[0];
        this.data = data;
        return data;
        //console.log(data);
    }

    parseValueSet(valueset, varnames=defaultVarNamesLet) {
        this.resetBF();
        if (valueset.MN.length > 0) {
            console.error("Value Set MN length > 0, define set to 0/1 (valueset.defto) or use minimization");
        }

        let data = new Or();        
        for (let i in valueset.M1){
            let subdata = new And();
            let ibin = bin(valueset.M1[i], valueset.N);
            for (let k in ibin){
                if (ibin[k] == 1){
                    subdata.push(this.reVar(varnames[k]));
                } else {
                    subdata.push(new Not(this.reVar(varnames[k])));
                }
            }
            //console.log(i, ibin, subdata)
            if (subdata.length > 0) {
               data.push(subdata);
            }
        }
        /*if (ntup){
            for (let i in valueset.MN){
                let subdata = new And();
                let ibin = bin(valueset.MN[i], valueset.N);
                for (let k in ibin){
                    if (ibin[k] == 1){
                        subdata.push(this.reVar(varnames[k]));
                    } else {
                        subdata.push(new Not(this.reVar(varnames[k])));
                    }
                }
                data.push(subdata);
            }
        }*/
        this.data = data;
        return data;
    }

    parseSubData(subdata) {
        let flag = false;
        let stop = false;
        while (!stop){
            flag = false;
            for (let i = subdata.length-1; i >= 0; i--) {
                if (subdata[i] == "!") {
                    subdata[i] = new Not(subdata[i+1]);
                    subdata.splice(i+1, 1);
                    flag = true;
                    break;
                }

            }
            if (flag) {
                continue;
            }

            flag = false;
            for (let i = subdata.length-1; i >= 0; i--) {
                if (subdata[i] == "&") {
                    subdata[i-1] = new And(subdata[i-1], subdata[i+1]);
                    subdata.splice(i, 2);
                    flag = true;
                    break;
                }

            }
            if (flag) {
                continue;
            }

            flag = false;
            for (let i = subdata.length-1; i >= 0; i--) {
                if (subdata[i] == "V") {
                    subdata[i-1] = new Or(subdata[i-1], subdata[i+1]);
                    subdata.splice(i, 2);
                    flag = true;
                    break;
                }

            }
            if (flag) {
                continue;
            }
            stop = true;

        }
        return subdata;
    }

    simplifySubdata(data) {
        if (data instanceof Var) {
            return data;
        }

        for (let i in data) {
            //console.log(i, data[i]);
            data[i] = this.simplifySubdata(data[i])
        }

        if (data instanceof Not){
            if (data[0] instanceof Not){
                data = data[0][0];
            }
        }

        for (let operand of [And, Or]){
            if (data instanceof operand){
                if (data.length == 1) {
                    data = data[0];
                }
                for (let i in data){
                    if (data[i] instanceof operand){
                        let subdata = data[i];
                        data.splice(i, 1);
                        for (let k in subdata){
                            data.push(subdata[k]);
                        }
                    }
                }
            }
        }
        return data
    }

    resetBF(){
        this.vars = new Map();    
        this.data = new Array();
    }

    simplify() {
        this.data = this.simplifySubdata(this.data);
        return this.data;
    }

    getVarOrder(varnames=defaultVarNamesLet) {
        let out = new Map();
        let count = 0;
        for (let i of varnames){
            if (this.vars.has(i)) {
                out.set(i, count);
                count++;
            }
        }
        return out;
    }

    get(data, order) {
        return this.data.get(data, order);
    }

    copy(revar = false) {
        let bf = new BooleanFunction();
        bf.data = this.data.copy();
        if (revar) {
            for (let v of this.vars.keys()) {
                bf.reVar(v);
            }
        } else {
            bf.vars = this.vars;
        }
        return bf;
    }

    getW() {
        let s = 0;
        let dnfvar = new Set();
        let dnffvar = new Set();
        let dnftvar = new Set();

        if (!(this.data instanceof Or)) {
            console.error("W param is only for DNF (Or)");
            return 0;
        }
        for (let impl of this.data) {
            if (impl instanceof And) {
                for (let v of impl) {
                    if (v instanceof Var) {
                        dnfvar.add(v.name);
                        dnftvar.add(v.name);
                        s++;
                    } else if (v instanceof Not) {
                        if (v[0] instanceof Var) {
                            dnfvar.add(v[0].name);
                            dnffvar.add(v[0].name);
                            s++;
                        } else {
                            console.error("W param is only for DNF (Or of And of Var or Not of Var)");
                            return 0;
                        }
                    } else {
                        console.error("W param is only for DNF (Or of And of Var or Not)");
                        return 0;
                    }
                }
            } else {
                console.error("W param is only for DNF (Or of And)");
                return 0
            }

        }

        let revars = 0;
        for (let v of dnfvar) {
            if (dnffvar.has(v) && dnftvar.has(v)) {
                revars++;
            }
        }

        return 3*dnfvar.size + s + revars;
    }

    divBFKparts(k) {
        if ((k==null) || (k <= 1)) {
            console.error("incorrect K parts of BF div");
        }
        let partitions = stirlingPartitions(this.data.length, k);
        let out = new Array();
        for (let partition of partitions) {
            let partis = new Array();
            for (let con of partition) {
                let varis = this.copy();
                varis.data = new Or();
                for (let i of con) {
                    varis.data.push(this.data[i].copy());
                }
                partis.push(varis);
            }
            out.push(partis);
        }
        return out;
    }

    getMinWBF(k) {
        let minW = +Infinity;
        let minComp = null;
        for (let bfparts of this.divBFKparts(k)) {
            let maxW = -Infinity;
            for (let bfn of bfparts) {
                let W = bfn.getW();
                if (maxW < W) {
                    maxW = W;
                }
            }
            if (minW > maxW) {
                minW = maxW;
                minComp = bfparts;
            }
        }
        return minComp;
    }

    toString() {
        return this.data.toString();
    }

    getInversed() {
        let ivs = new ValueSet(this.vars.size);
        ivs.setBFdef(this);
        ivs.inverseSet();
        let iqmc = new QuineMcCluskey(ivs);
        let iic = new ImplicantChart(iqmc.process(), iqmc.getM1());
        return iic.get();
    }
}

class Var {
    constructor (name) {
        this.name = name;
    }

    get(data, order) {
        return !!(data[order.get(this.name)])
    }

    getName() {
        return this.name;
    }

    copy() {
        return new Var(this.name);
    }

    toString() {
        return this.name;
    }
}

class And extends Array {
    constructor (...members) {
        super(...members);
    }

    get(data, order) {
        let f = true;
        for (let i of this) {
            f = f && i.get(data, order);
        }
        return !!(f);
    }

    getName() {
        return this[0].name;
    }

    copy() {
        let ni = new And();
        for (let member of this) {
            ni.push(member.copy());
        }
        return ni;
    }

    toString() {
        let out = "("
        for (let member of this) {
            out += member.toString() + "&";
        }
        return out.slice(0, -1) + ")";
    }
}

class Not extends Array {
    constructor (...members) {
        if (members.length != 1){
            console.error("Not members.length != 1");
        }
        super(...members);
    }

    get(data, order) {
        return !(this[0].get(data, order));
    }

    copy() {
        return new Not(this[0].copy());
    }

    toString() {
        if (this[0] instanceof Var) {
            return "!" + this[0].toString() + "";
        }
        else {
            return "!(" + this[0].toString() + ")";
        }
    }
}

class Or extends Array {
    constructor (...members) {
        super(...members);
    }

    get(data, order) {
        let f = false;
        for (let i of this) {
            f = f || i.get(data, order);
        }
        return !!(f);
    }

    copy() {
        let ni = new Or();
        for (let member of this) {
            ni.push(member.copy());
        }
        return ni;
    }

    toString() {
        let out = "("
        for (let member of this) {
            out += member.toString() + "V";
        }
        return out.slice(0, -1) + ")";
    }
}


class ValueSet {
    constructor (N) {
        this.N = N;
        this.M0 = new Array();
        this.MN = new Array();
        this.M1 = new Array();
    }

    setM1def (M1){
        this.resetM();
        this.M1 = M1;
        this.M0 = this.inverseM(M1);
        this.MN = new Array();
    }

    setM0def (M0){
        this.resetM();
        this.M0 = M0;
        this.M1 = this.inverseM(M0);
        this.MN = new Array();
    }

    setBFdef(bf, varnames=defaultVarNamesLet) {
        this.resetM();
        for (let i = 0; i < 2**this.N; i++) {
            if (bf.get(bin(i, this.N), bf.getVarOrder(varnames))) {
                this.M1.push(i);
            }
        }
        this.M0 = this.inverseM(this.M1);
        this.MN = new Array();
    }

    setM0M1undef(M0, M1) {
        this.resetM();
        this.M0 = M0;
        this.M1 = M1;
        for (let i = 0; i < 2**this.N; i++) {
            if (!M0.includes(i) && !M1.includes(i)) {
                this.MN.push(i);
            }
        }
    }

    setM0MNundef(M0, MN) {
        this.resetM();
        this.M0 = M0;
        this.MN = MN;
        for (let i = 0; i < 2**this.N; i++) {
            if (!M0.includes(i) && !MN.includes(i)) {
                this.M1.push(i);
            }
        }
    }

    setM1MNundef(M1, MN) {
        this.resetM();
        this.M1 = M1;
        this.MN = MN;
        for (let i = 0; i < 2**this.N; i++) {
            if (!M1.includes(i) && !MN.includes(i)) {
                this.M0.push(i);
            }
        }
    }

    defto(lou=true) {
        if (lou) {
            for (let i of this.MN) {
                this.M1.push(i);
            }
            this.MN = new Array();
        } else {
            for (let i of this.MN) {
                this.M0.push(i);
            }
            this.MN = new Array();
        }
    }


    inverseM(M) {
        let Minv = new Array();
        for (let i = 0; i < 2**this.N; i++) {
            if (!M.includes(i)) {
                Minv.push(i);
            }
        }
        return Minv;
    }

    inverseSet() {
        let Minv = this.M0;
        this.M0 = this.M1;
        this.M1 = Minv;
    }

    resetM(){
        this.M0 = new Array();
        this.MN = new Array();
        this.M1 = new Array();
    }
}

function bin(decint, N=null) {
    let bindata = new Array();
    while (decint > 0) {
        bindata.push(decint%2);
        decint = Math.floor(decint/2);
    }
    if (N != null){
        let delta = N-bindata.length;
        if (delta < 0) {
            console.warn("In bin length > N")
        }
        for (let i = 0; i < delta; i++){
            bindata.push(0)
        }
    }
    return bindata.reverse();
}

function dec(binarr) {
    let delta = binarr.length;
    let decdata = 0;
    for (let i = 0; i < delta; i++) {
        decdata += binarr[i] * (2 ** (delta-i-1))
    }
    return decdata;
}

function gray(x) {
    return x^(x>>1);
}

function implicantValue(implicant, data) {
    let out = true;
    for (let i in implicant) {
        if (implicant[i] == 1) {
            out = out && data[i];
        } else if (implicant[i] == 0) {
            out = out && (!data[i]);
        }
    }
    return !!(out);
}


function reverseMap(map) {
    let out = new Map();
    for (const [key, value] of Object.entries(map)) {
        out.set(value, key);
    }
    return out;
}

function stirlingPartitions(n, k) {
    // !!! FUNCTION BY AI !!! REFACTOR IT !!!
    let result = [];
    let elements = [];
    for (let i = 0; i < n; i++) {
        elements.push(i);
    }
    function generate(index, currentPartitions) {
        if (index === n) {
            if (currentPartitions.length === k) {
                let copy = [];
                for (let i = 0; i < currentPartitions.length; i++) {
                    copy.push([...currentPartitions[i]]);
                }
                result.push(copy);
            }
            return;
        }
        for (let i = 0; i < currentPartitions.length; i++) {
            currentPartitions[i].push(elements[index]);
            generate(index + 1, currentPartitions);
            currentPartitions[i].pop();
        }
        if (currentPartitions.length < k) {
            currentPartitions.push([elements[index]]);
            generate(index + 1, currentPartitions);
            currentPartitions.pop();
        }
    }
    generate(0, []);
    return result;
}


class KarnaughMap{
    constructor (N) {
        this.data = new Array();
        this.ys = Math.floor(N/2.0)
        this.xs = Math.ceil(N/2.0)
        this.yn = 2**this.ys;
        this.xn = 2**this.xs;
        
        this.c = new Map();
        for (let y = 0; y < this.yn; y++){
            for (let x = 0; x < this.xn; x++){
                this.c.set(bin(gray(x), this.xs).concat(bin(gray(y), this.ys)), [y, x]);
            }
        }
        
        

        for (let y = 0; y < this.yn; y++){
            this.data.push(new Array());
            for (let x = 0; x < this.xn; x++){
                this.data[y].push(undefined);
            }
        }
    }

    get(y, x) {
        return this.data[y%this.ys][x%this.xs];
    }

    set(y, x, value) {
        this.data[y%this.ys][x%this.xs] = value;
    }

    getBoxes() {
        let sboxes = new Map();
        for (let y = this.yn; y >=1; y/=2) {
            for (let x = this.xn; x >=1; x/=2){
                let S = x*y;
                if (!sboxes.has(S)){
                    sboxes.set(S, new Array());
                }
                sboxes.get(S).push([y, x]);
            }
        }
        let boxes = new Array();
        for (let i of Array.from(sboxes.keys()).sort(function(a, b) {return a - b;}).reverse()) {
            boxes = boxes.concat(sboxes.get(i))
        }
        return boxes;
    }
}


class MinimizationMethod {
    constructor() {}
    
    get(varnames=defaultVarNamesLet) {
        let data = this.process();
        let out = new BooleanFunction();
        let dis = new Or();
        for (let condata of data) {
            let con = new And();
            for (let i in condata) {
                if (condata[i] == 1) {
                    con.push(out.reVar(varnames[i]));
                } else if (condata[i] == 0) {
                    con.push(new Not(out.reVar(varnames[i])));
                } else {
                    out.reVar(varnames[i])
                }
            }
            dis.push(con);
        }
        out.data = dis;
        return out;
    }
}


class QuineMcCluskey extends MinimizationMethod{
    constructor (valueset) {
        super();
        this.valueset = valueset;
    }

    getM(){
        return this.valueset.M1.concat(this.valueset.MN);
    }

    getM1(){
        return this.valueset.M1;
    }

    process(data=null, end=new Array()) {
        //console.log("!", data, end)
        if (data==null) {
            data = this.getData(this.getM());
        }
        let out = new Array();
        let temp = new Array();
        for (let i = 0; i < this.valueset.N; i++) {
            for (let k = 0; k < data.get(i).length; k++){
                let flag = false;
                let a = data.get(i)[k];
                for (let j = 0; j < data.get(i+1).length; j++) {
                    let b = data.get(i+1)[j];
                    let result = this.glue(a, b);
                    if (result[0]) {
                        flag = true;
                        temp.push(b);
                        out.push(result[1]);
                    }
                }
                if ((!flag) && !temp.includes(a)) {
                    end.push(a);
                }
            }
        }
        if (out.length > 0) {
            // this.getData(out, false) можно вынести в визуализатор
            return this.process(this.getData(out, false), end)
        } else {
            let ret = new Array();
            for (let a of end) {   
                let count = 0;
                for (let b of ret) {
                    let nsame = false;
                    for (let i = 0; i < a.length; i++) {
                        if (a[i] != b[i]) {
                            nsame = true;
                            break
                        }
                    }
                    if (nsame) {
                        count++
                    }
                }
                if (count == ret.length) {
                    ret.push(a);
                }
            }
            
            return ret;
        }
    }

    glue(a, b) {
        let c =  Array.from(a)
        let flag = true;
        for (let i = 0; i < a.length; i++) {
            if ((a[i] == -1 || b[i] == -1) && (a[i]!=b[i])) {
                flag = false;
            }
        }
        let count = 0;
        for (let i = 0; i < a.length; i++) {
            if ((a[i]!=b[i]) && (a[i]!=-1)) {
                c[i] = -1
                count++;
            }
        }
        if (count>1) {
            flag = false;
        }

        return [flag, c];

    }

    getData(valuedata, tobin=true) {
        let data = new Map();

        for (let i = 0; i < this.valueset.N+1; i++) {
            data.set(i, new Array());
        }

        for (let i of valuedata) {
            let x = [];
            if (tobin) {
                x = bin(i, this.valueset.N);
            } else {
                x = i;
            }
            data.get(x.filter(i => i === 1).length).push(x);
        }
        return data;
    }
}

class ImplicantChart extends MinimizationMethod {
    constructor (rows, columns) {
        super();
        this.rows = rows; // строки
        this.columns = columns; // столбцы
    }

    getData() {
        let data = new Array();
        for (let y in this.rows) {
            let row = new Array();
            for (let x in this.columns) {
                row.push(implicantValue(this.rows[y], bin(this.columns[x], this.rows[y].length)));
            }
            data.push(row);
        } 
        return data;
    }

    process() {
        let data = this.getData();
        let out = new Array();
        let mcolumns = new Array();
        
        while (mcolumns.length < this.columns.length){
            let mcount = 0;
            for (let y in this.rows) {
                let count = 0;
                for (let x in this.columns) {
                    if (data[y][x] && !mcolumns.includes(x)) {
                        count++;
                    }
                }
                
                mcount = Math.max(mcount, count);
            }

            for (let y in this.rows) {
                let count = 0;
                for (let x in this.columns) {
                    if (data[y][x] && !mcolumns.includes(x)) {
                        count++;
                    }
                }
                if (count == mcount) {
                    for (let x in this.columns) {
                        if (data[y][x] && !mcolumns.includes(x)) {
                            mcolumns.push(x);
                        }
                    }
                    out.push(this.rows[y]);
                    break;
                }
            }
            // mcolumns можно вынести в визуализатор
        }
        return out;
    }
}
