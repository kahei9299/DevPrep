## Approach

Implement a hash set using a boolean array of size 10^6 + 1 (the problem's value range). This avoids complex hashing for the constrained input.

## Complexity Analysis

- **Time Complexity:** O(1) per operation
- **Space Complexity:** O(max_value) for the boolean array

## C++20 Implementation

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> runHashSet(vector<string>& operations, vector<int>& values) {
        vector<bool> set(1000001, false);
        vector<int> result;
        for (int i = 0; i < (int)operations.size(); i++) {
            if (operations[i] == "add") {
                set[values[i]] = true;
            } else if (operations[i] == "remove") {
                set[values[i]] = false;
            } else if (operations[i] == "contains") {
                result.push_back(set[values[i]] ? 1 : 0);
            }
        }
        return result;
    }
};
```

## Important Edge Cases

- Remove before add: no effect
- Add duplicate: idempotent
- Contains on empty set: returns false
