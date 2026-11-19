// Moodbox Looks host script. Plain-string results: "ok:..." / "err:<code>".
// Params travel as "Name=value" lines; colours as "r,g,b". Names match the Moodbox effect.

var MB_MATCH = "MG Moodbox";

function mbInstalled() {
    for (var i = 0; i < app.effects.length; i++) {
        if (app.effects[i].matchName === MB_MATCH) return true;
    }
    return false;
}

function mbComp() {
    var comp = app.project.activeItem;
    return comp && comp instanceof CompItem ? comp : null;
}

function mbEffectOn(layer) {
    var fx = layer.property("ADBE Effect Parade");
    if (!fx) return null;
    for (var i = 1; i <= fx.numProperties; i++) {
        if (fx.property(i).matchName === MB_MATCH) return fx.property(i);
    }
    return null;
}

// Moodbox on a selected layer, else anywhere in the comp; optionally create one.
function mbTarget(comp, create) {
    var sel = comp.selectedLayers, i, e;
    for (i = 0; i < sel.length; i++) {
        e = mbEffectOn(sel[i]);
        if (e) return e;
    }
    for (i = 1; i <= comp.numLayers; i++) {
        e = mbEffectOn(comp.layer(i));
        if (e) return e;
    }
    if (!create) return null;

    if (sel.length) {
        var fx = sel[0].property("ADBE Effect Parade");
        if (fx && fx.canAddProperty(MB_MATCH)) return fx.addProperty(MB_MATCH);
    }
    var adj = comp.layers.addSolid([1, 1, 1], "Makimood", comp.width, comp.height, comp.pixelAspect, comp.duration);
    adj.adjustmentLayer = true;
    return adj.property("ADBE Effect Parade").addProperty(MB_MATCH);
}

// Renders the current frame with every Moodbox switched off. Returns "ok:<png path>".
function mbGrab() {
    var comp = mbComp();
    if (!comp) return "err:nocomp";

    var disabled = [];
    app.beginUndoGroup("Makimood preview");
    try {
        for (var i = 1; i <= comp.numLayers; i++) {
            var e = mbEffectOn(comp.layer(i));
            if (e && e.enabled) {
                e.enabled = false;
                disabled.push(e);
            }
        }
        var file = new File(Folder.temp.fsName + "/moodbox_frame_" + new Date().getTime() + ".png");
        comp.saveFrameToPng(comp.time, file);
        for (var k = 0; k < disabled.length; k++) disabled[k].enabled = true;
        app.endUndoGroup();
        return "ok:" + file.fsName;
    } catch (err) {
        for (var m = 0; m < disabled.length; m++) disabled[m].enabled = true;
        app.endUndoGroup();
        return "err:" + err.toString();
    }
}

// Reads the given params ("Name\nName...") from the target Moodbox. "ok:" when there is none.
function mbRead(namesText) {
    var comp = mbComp();
    if (!comp) return "err:nocomp";
    var e = mbTarget(comp, false);
    if (!e) return "ok:";

    var names = namesText.split("\n"), out = [];
    for (var i = 0; i < names.length; i++) {
        var p = e.property(names[i]);
        if (!p) continue;
        var v = p.valueAtTime(comp.time, false);
        out.push(names[i] + "=" + (v instanceof Array ? [v[0], v[1], v[2]].join(",") : v));
    }
    return "ok:" + out.join("\n");
}

function mbApply(data) {
    if (!mbInstalled()) return "err:noplugin";
    var comp = mbComp();
    if (!comp) return "err:nocomp";

    var lines = data.split("\n");
    app.beginUndoGroup("Makimood: apply look");
    try {
        var e = mbTarget(comp, true);
        for (var i = 0; i < lines.length; i++) {
            var eq = lines[i].indexOf("=");
            if (eq < 0) continue;
            var p = e.property(lines[i].substring(0, eq));
            if (!p) continue;
            var raw = lines[i].substring(eq + 1), v;
            if (raw.indexOf(",") >= 0) {
                var c = raw.split(",");
                v = [parseFloat(c[0]), parseFloat(c[1]), parseFloat(c[2]), 1];
            } else {
                v = parseFloat(raw);
            }
            if (p.numKeys > 0) p.setValueAtTime(comp.time, v);
            else p.setValue(v);
        }
        var layerName = e.parentProperty.parentProperty.name;
        app.endUndoGroup();
        return "ok:" + layerName;
    } catch (err) {
        app.endUndoGroup();
        return "err:" + err.toString();
    }
}
