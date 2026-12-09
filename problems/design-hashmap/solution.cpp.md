## Approach

Use a fixed-size array for direct addressing within the problem's key range. Store -1 as sentinel for missing keys.

## Complexity Analysis

- **Time Complexity:** O(1) per operation
- **Space Complexity:** O(max_key)

## C++20 Implementation

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> runHashMap(vector<string>& operations, vector<vector<int>>& args) {
        vector<int> map(1000001, -1);
        vector<int> result;
        for (int i = 0; i < (int)operations.size(); i++) {
            if (operations[i] == "put") {
                map[args[i][0]] = args[i][1];
            } else if (operations[i] == "get") {
                result.push_back(map[args[i][0]]);
            } else if (operations[i] == "remove") {
                map[args[i][0]] = -1;
            }
        }
        return result;
    }
};
```

## Important Edge Cases

- Get on missing key: returns -1
- Put overwrites existing key
- Remove then get: returns -1
