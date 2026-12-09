## Approach

Traverse digits from right to left. If the digit is less than 9, increment and return. Otherwise set to 0 and carry. If carry remains after processing all digits, prepend 1.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1) extra (modifies in place, except the rare carry case).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> plusOne(vector<int>& digits) {
        for (int i = digits.size() - 1; i >= 0; i--) {
            if (digits[i] < 9) {
                digits[i]++;
                return digits;
            }
            digits[i] = 0;
        }
        digits.insert(digits.begin(), 1);
        return digits;
    }
};
```

## Important Edge Cases

- All 9s: [9, 9, 9] → [1, 0, 0, 0].
- Single digit: [0] → [1].
