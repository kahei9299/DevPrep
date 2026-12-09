## Approach

Use a stack to simulate collisions. Iterate through asteroids: positive ones always push. For negative ones, pop smaller positive asteroids off the stack. If a same-size positive is on top, both destroy. If the stack top is negative or empty, push the current asteroid.

## Complexity Analysis

- **Time Complexity:** O(n) — each asteroid is pushed and popped at most once.
- **Space Complexity:** O(n) for the result stack.

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> asteroidCollision(vector<int>& asteroids) {
        vector<int> st;
        for (int a : asteroids) {
            bool destroyed = false;
            while (!st.empty() && a < 0 && st.back() > 0) {
                if (st.back() < -a) {
                    st.pop_back();
                } else if (st.back() == -a) {
                    st.pop_back();
                    destroyed = true;
                    break;
                } else {
                    destroyed = true;
                    break;
                }
            }
            if (!destroyed) st.push_back(a);
        }
        return st;
    }
};
```

## Important Edge Cases

- All asteroids moving same direction — no collisions.
- Chain destruction where one large asteroid destroys several smaller ones.
- Equal-size opposite asteroids that mutually destroy.
