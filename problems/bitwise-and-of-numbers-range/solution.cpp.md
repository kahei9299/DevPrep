## Approach

The bitwise AND of a range [left, right] keeps only the common prefix of their binary representations. Right-shift both until they're equal (tracking shift count), then left-shift back.

## Complexity Analysis

- **Time Complexity:** O(32) = O(1).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
using namespace std;

class Solution {
public:
    int rangeBitwiseAnd(int left, int right) {
        int shift = 0;
        while (left != right) {
            left >>= 1;
            right >>= 1;
            shift++;
        }
        return left << shift;
    }
};
```

## Important Edge Cases

- left == right: return that value.
- left = 0: result is always 0.
