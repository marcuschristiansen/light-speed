#!/bin/sh
# Joins the parts in src/ into one self-contained index.html.
cd "$(dirname "$0")" || exit 1
{ cat src/0-head.html src/1-physics.js src/2-shaders.js src/3-scene.js src/4-app.js; printf '}\n</script>\n</body>\n</html>\n'; } > index.html
echo "Built index.html ($(wc -c < index.html) bytes)"
