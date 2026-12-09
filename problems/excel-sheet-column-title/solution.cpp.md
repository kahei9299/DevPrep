## Approach

This is a base-26 conversion, but 1-indexed (A=1, not A=0). At each step, decrement by 1 to make it 0-indexed, then take mod 26 for the current digit and divide by 26 for the remaining digits. Build the string in reverse.

## Complexity Analysis

- **Time Complexity:** O(log₂₆ n).
- **Space Complexity:** O(log₂₆ n) for the result string.

## C++20 Implementation

```cpp
#include <string>
#include <algorithm>
using namespace std;

class Solution {
public:
    string convertToTitle(int columnNumber) {
        string result;
        while (columnNumber > 0) {
            columnNumber--;
            result += (char)('A' + columnNumber % 26);
            columnNumber /= 26;
        }
        ranges::reverse(result);
        return result;
    }
};
```

## Important Edge Cases

- Column 1 → "A", column 26 → "Z", column 27 → "AA".
- Column 702 → "ZZ".
