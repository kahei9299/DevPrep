## Approach

Compare characters column by column across all strings. Stop when characters differ or any string ends.

## Complexity Analysis

- **Time Complexity:** O(S) where S is the sum of all characters
- **Space Complexity:** O(1) beyond the output

## C++20 Implementation

```cpp
#include <vector>
#include <string>
using namespace std;

class Solution {
public:
    string longestCommonPrefix(vector<string>& strs) {
        if (strs.empty()) return "";
        for (int i = 0; i < (int)strs[0].size(); i++) {
            for (int j = 1; j < (int)strs.size(); j++) {
                if (i >= (int)strs[j].size() || strs[j][i] != strs[0][i]) {
                    return strs[0].substr(0, i);
                }
            }
        }
        return strs[0];
    }
};
```

## Important Edge Cases

- Single string: the entire string is the prefix
- Empty string in the array: prefix is empty
- All identical strings: the whole string is the prefix
