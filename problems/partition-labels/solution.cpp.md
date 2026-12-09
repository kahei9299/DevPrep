## Approach

Record the last occurrence of each character. Scan left to right, tracking the farthest last-occurrence of any character seen. When the current index reaches that boundary, end the current partition.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1) — fixed 26-character map.

## C++20 Implementation

```cpp
#include <vector>
#include <string>
using namespace std;

class Solution {
public:
    vector<int> partitionLabels(string s) {
        int last[26] = {};
        for (int i = 0; i < (int)s.size(); i++)
            last[s[i] - 'a'] = i;
        
        vector<int> res;
        int start = 0, end = 0;
        for (int i = 0; i < (int)s.size(); i++) {
            end = max(end, last[s[i] - 'a']);
            if (i == end) {
                res.push_back(end - start + 1);
                start = i + 1;
            }
        }
        return res;
    }
};
```

## Important Edge Cases

- Single character string: one partition of size 1.
- All distinct characters: each is its own partition.
