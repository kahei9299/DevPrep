## Approach

Track the range of possible open-parenthesis counts: `lo` and `hi`. `(` increments both, `)` decrements both, `*` decrements `lo` and increments `hi`. Clamp `lo` at 0. If `hi` ever drops below 0, return false. At the end, check `lo == 0`.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <string>
using namespace std;

class Solution {
public:
    bool checkValidString(string s) {
        int lo = 0, hi = 0;
        for (char c : s) {
            if (c == '(') { lo++; hi++; }
            else if (c == ')') { lo--; hi--; }
            else { lo--; hi++; }
            if (hi < 0) return false;
            lo = max(lo, 0);
        }
        return lo == 0;
    }
};
```

## Important Edge Cases

- Empty string: valid.
- All `*`: valid (treat all as empty).
- Unbalanced: `lo > 0` at end means too many unmatched `(`.
