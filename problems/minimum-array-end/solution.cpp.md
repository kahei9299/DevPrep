## Approach

We need the n-th smallest number whose AND with all previous numbers in the sequence equals `x`. The sequence starts with `x`, and each subsequent number must have all bits of `x` set. We fill the "free" bit positions (bits not set in `x`) with the binary representation of `(n-1)`.

## Complexity Analysis

- **Time Complexity:** O(64) = O(1) — iterate over bit positions.
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <string>
using namespace std;

class Solution {
public:
    string minEnd(int n, int x) {
        long long result = x;
        long long remaining = n - 1;
        long long bit = 1;
        while (remaining > 0) {
            if (!(result & bit)) {
                if (remaining & 1)
                    result |= bit;
                remaining >>= 1;
            }
            bit <<= 1;
        }
        return to_string(result);
    }
};
```

## Important Edge Cases

- n = 1: return x itself.
- x = 0: returns n - 1.
- Large n values: result can exceed 32 bits, use long long.
