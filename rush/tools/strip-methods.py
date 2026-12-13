# Remove named methods (and the comment block directly above each) from a class in a source file.  python3 tools/strip-methods.py <file> name [name …]
import re, sys
f = sys.argv[1]; names = sys.argv[2:]; L = open(f).read().split('\n'); cut = 0
for name in names:
    i = next((k for k, l in enumerate(L) if re.match(r'  \*?' + re.escape(name) + r'\(', l)), None)
    if i is None: print('not found:', name); continue
    j = i
    if L[i].count('{') != L[i].count('}') or not L[i].rstrip().endswith('}'):
        j = i + 1
        while L[j] != '  }': j += 1
    a = i
    while a > 0 and (L[a - 1].startswith('  //') or L[a - 1].startswith('   *') or L[a - 1].startswith('  /**')): a -= 1
    cut += j - a + 1; del L[a:j + 1]
    while a < len(L) and a > 0 and L[a] == '' and L[a - 1] == '': del L[a]
open(f, 'w').write('\n'.join(L)); print(f, 'removed', cut, 'lines')
