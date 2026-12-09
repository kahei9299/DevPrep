## Approach

Implement a stack using a single queue. On push, add the element, then rotate the queue by popping and re-pushing all previous elements. This makes the new element the front, so pop is O(1).

## Complexity Analysis

- **Time Complexity:** O(n) per push, O(1) per pop/top
- **Space Complexity:** O(n)

## C++20 Implementation

```cpp
#include <string>
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    vector<int> runStackUsingQueues(vector<string>& operations, vector<int>& values) {
        queue<int> q;
        vector<int> result;
        for (int i = 0; i < (int)operations.size(); i++) {
            if (operations[i] == "push") {
                q.push(values[i]);
                int sz = q.size();
                for (int j = 0; j < sz - 1; j++) {
                    q.push(q.front());
                    q.pop();
                }
            } else if (operations[i] == "pop") {
                result.push_back(q.front());
                q.pop();
            } else if (operations[i] == "top") {
                result.push_back(q.front());
            } else if (operations[i] == "empty") {
                result.push_back(q.empty() ? 1 : 0);
            }
        }
        return result;
    }
};
```

## Important Edge Cases

- Pop/top on empty stack: undefined by problem constraints
- Push then immediate pop: returns the pushed element
- Multiple pushes then pops: LIFO order
