import { Parser } from "htmlparser2";

function events(data, step) {
    const ev = [];
    let buf = "";
    function flush() {
        if (buf) {
            ev.push(`T:${JSON.stringify(buf)}`);
            buf = "";
        }
    }
    const handler = {
        onparserinit() {},
        onreset() {},
        onend() {},
        onerror() {
            flush();
            ev.push("E");
        },
        onclosetag(name, implied) {
            flush();
            ev.push(`C:${name}${implied ? "*" : ""}`);
        },
        onopentagname(name) {
            flush();
            ev.push(`O:${name}`);
        },
        onattribute() {},
        onopentag() {},
        ontext(text) {
            buf += text;
        },
        oncomment(text) {
            flush();
            ev.push(`M:${JSON.stringify(text)}`);
        },
        oncdatastart() {},
        oncdataend() {},
        oncommentend() {},
        onprocessinginstruction(name, data) {
            flush();
            ev.push(`P:${name}=${JSON.stringify(data)}`);
        },
    };
    const parser = new Parser(handler, { decodeEntities: true });
    if (!step) parser.end(data);
    else {
        for (let i = 0; i < data.length; i += step) parser.write(data.slice(i, i + step));
        parser.end();
    }
    flush();
    return ev.join(" ");
}

const samples = [
    ["plain", "<script>a</script>"],
    ["once", "<script><!--</script>z"],
    ["nest", "<script><!--<script></script>--></script>z"],
    ["late", "<script><!--<script>ab</script>cd-->ef</script>z"],
    ["style", "<style><!--<style></style>--></style>z"],
    ["title", "<title><!--<script></script>--></title>z"],
    ["pre", "<script><!--<scriptx></script>z"],
    ["sp", "<script><!--<script ></script>--></script>z"],
    ["amp", "<script>a&amp;b</script>"],
    ["para", "<p>a</p>"],
];

for (const [name, data] of samples) {
    const page = events(data, 0);
    const one = events(data, 1) === page ? 1 : 0;
    const trip = events(data, 3) === page ? 1 : 0;
    console.log(name, "page", page, "one", one, "trip", trip);
}
