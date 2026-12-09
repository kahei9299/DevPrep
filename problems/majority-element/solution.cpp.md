## Approach

Use Boyer-Moore voting algorithm. Maintain a candidate and a count. When count drops to zero, pick a new candidate. The majority element (appearing more than n/2 times) always survives.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(1)

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int majorityElement(vector<int>& nums) {
        int candidate = 0, count = 0;
        for (int x : nums) {
            if (count == 0) candidate = x;
            count += (x == candidate) ? 1 : -1;
        }
        return candidate;
    }
};
```

## Important Edge Cases

- Single element: that element is the majority
- Two distinct values: the more frequent one wins
