## Approach

Map each Roman numeral character to its value. Scan right to left; if the current value is less than the previous one, subtract it (handles IV, IX, etc.). Otherwise add it.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <string>
#include <unordered_map>
using namespace std;

class Solution {
public:
    int romanToInt(string s) {
        unordered_map<char, int> val = {
            {'I', 1}, {'V', 5}, {'X', 10}, {'L', 50},
            {'C', 100}, {'D', 500}, {'M', 1000}
        };
        int result = 0, prev = 0;
        for (int i = s.size() - 1; i >= 0; i--) {
            int cur = val[s[i]];
            result += (cur < prev) ? -cur : cur;
            prev = cur;
        }
        return result;
    }
};
```

## Important Edge Cases

- Subtractive cases: IV (4), IX (9), XL (40), XC (90), CD (400), CM (900).
