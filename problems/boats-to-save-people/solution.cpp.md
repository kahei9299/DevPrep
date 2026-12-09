## Approach

Sort the array. Use two pointers — pair the lightest person with the heaviest if they fit together within the limit. Otherwise the heaviest goes alone. Count the boats.

## Complexity Analysis

- **Time Complexity:** O(n log n) for sorting
- **Space Complexity:** O(1)

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int numRescueBoats(vector<int>& people, int limit) {
        ranges::sort(people);
        int l = 0, r = (int)people.size() - 1, boats = 0;
        while (l <= r) {
            if (people[l] + people[r] <= limit) l++;
            r--;
            boats++;
        }
        return boats;
    }
};
```

## Important Edge Cases

- Everyone fits in pairs: n/2 boats
- No one can pair: n boats
- Single person: 1 boat
