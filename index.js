const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
require('dotenv').config();
var jwt = require('jsonwebtoken');
const cors = require('cors')
const app = express();
const port = 5000;


//middleware
app.use(cors())
app.use(express.json())

const verifyToken = (req,res, next) =>{
  const authorization = req.headers.authorization
    if(!authorization){
        return res.status(403).send({message: "unauthorized access"})
    }
    const token = authorization.split(' ')[1]
    if(!token){
        return res.status(403).send({message: 'unauthorized access'})
    }
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) =>{
        if(err){
            return res.status(401).send({message: "forbidden access"})
        }
        req.token_email = decoded.email
        next()
    })
}

const verifyAdmin = async(req, res, next) =>{
      const email = req.decoded_email;
      const query = {email}
      const user = await UserCollection.findOne(query)
      if(!user || user?.role !== "admin" ){
        return res.status(403).send({message: "forbidden access"})
      }
      next()
    }

const client = new MongoClient(`mongodb://${process.env.DB_USER}:${process.env.DB_PASS}@ac-eqifd2k-shard-00-00.tbmejyb.mongodb.net:27017,ac-eqifd2k-shard-00-01.tbmejyb.mongodb.net:27017,ac-eqifd2k-shard-00-02.tbmejyb.mongodb.net:27017/?ssl=true&replicaSet=atlas-bvjx8p-shard-0&authSource=admin&appName=Cluster0`);


async function connectToMongoDB() {
  try {
    await client.connect();

    const empployee = client.db("employee-management")
    const UserCollection = empployee.collection("UserCollection")
    const EmployeeCollection = empployee.collection("EmployeeCollection")
    const DistrictCollection = empployee.collection("DistrictCollection")
    const UpazillaCollection = empployee.collection("UpazillaCollection")
    const PayrollCollection = empployee.collection("PayrollCollection")
    const PerformanceCollection = empployee.collection("PerformanceCollection")
    const PromotionCollection = empployee.collection("PromotionCollection")
    const AttendenceCollection = empployee.collection("AttendenceCollection")
    const OvertimeCollection = empployee.collection("OvertimeCollection")
    const LeaveCollection = empployee.collection("LeaveCollection")
    const ConfirmationCollection = empployee.collection("ConfirmationCollection")
    const RecruitmentCollection = empployee.collection("RecruitmentCollection")


    app.post("/getToken", (req, res) =>{
      const loggedUser = req.body;
      const token = jwt.sign(loggedUser, process.env.JWT_SECRET,{expiresIn: "1h"})
      res.send({token: token})
    })
    // ------------- districts & Upazilla ---------

    app.get("/district", async(req, res) =>{
      const result = await DistrictCollection.find().toArray()
      res.send(result)
    })

    app.get("/upazilla", async(req, res) =>{
      const result = await UpazillaCollection.find().toArray()
      res.send(result)
    })
    // ------------- userList -----------

    app.get("/users/role", async(req, res) =>{
      const {email} = req.query;
      const query = {}
      if(email){
        query.email = email
      }
      const result = await UserCollection.find(query)
      res.send({role: result?.role || "user"})
    })
    
    app.post("/user", async(req,res) =>{
      const query = req.body;
      query.role = "user"
      const result = await UserCollection.insertOne(query)
      res.send(result)
    })

    // ----------------- employee lists -----------

    app.get("/employee-stats", async(req,res) =>{
      const emplStates = await EmployeeCollection.aggregate([
        {
          $group : {
            _id: "employee_id",
            total: {$sum: 1}
          }
        }
      ]).toArray()
      res.send(emplStates)
    })
    
  app.get("/employees", verifyToken, async (req, res) => {
    const result = await EmployeeCollection.find().toArray()
    res.send(result)
    });

    app.get("/empl", async(req,res) =>{
      const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 7, 100);
    const skip = (page - 1) * limit;

    const [result, total] = await Promise.all([
        EmployeeCollection
            .find({}, {
                projection: {
                    employee_id: 1,
                    employee_name: 1,
                    employee_photo: 1,
                    employee_phone: 1,
                    employee_department: 1,
                    employee_designation: 1,
                    employee_joined_date: 1,
                    employee_status: 1,
                },
            })
            .sort({ _id: -1 })
            .skip(skip)
            .limit(limit)
            .toArray(),
        EmployeeCollection.estimatedDocumentCount(),
      ]);

      res.send({
        result,
        total,
        TotalPages: Math.ceil(total / limit),
        currentPage: page,
      });
    })

    app.get("/empl/:empl_id", async(req,res) =>{
      const {empl_id} = req.params
      const result = await EmployeeCollection.findOne({employee_id: empl_id})
      res.send(result)
    })

    app.post("/new_empl", async(req,res) =>{
      const employee = req.body;
      const result = await EmployeeCollection.insertOne(employee)
      res.send(result)
    })

    app.patch("/empl/:empl_id", async(req,res) =>{
      const {empl_id} = req.params;
      const updatedDoc = req.body
      const result = await EmployeeCollection.updateOne({employee_id: empl_id}, { $set: updatedDoc })
      res.send(result)
    })

    app.delete("/empl/:empl_id", async(req, res) =>{
      const {emplId} = req.params;
      const result = await EmployeeCollection.deleteOne(emplId)
      res.send(result)
    })


    // ----------- employee payroll ----------

    app.get("/empl_payroll", async(req,res) =>{
      const result = await PayrollCollection.find().toArray()
      res.send(result)
    })

    app.get("/empl_payroll/:id", async(req,res) =>{
      const id = req.params.id
      const query = {_id: new ObjectId(id)}
      const result = await PayrollCollection.findOne(query)
      res.send(result)
    })

    app.post("/empl_pay", async(req,res) =>{
      const query = req.body;
      const result = await PayrollCollection.insertOne(query)
      res.send(result)
    })

    app.patch("/empl_pay/:id", async(req,res) =>{
      const id = req.params.id
      const objId = {_id: new ObjectId(id)}
      const {status} = req.body
      const result = await PayrollCollection.updateOne(
        objId,  
        {
          $set: {
          status: status
        }   
      }
    )
      res.send(result)
    })

    app.get("/payroll_stat", async(req,res) =>{
      const payrollStat = await PayrollCollection.aggregate([
       {
        $facet: {          
         "pending":  [
          {    
          $match: {status: "Pending"}
        }
        ],
         "processing":  [
          {    
          $match: {status: "Processing"}
        }
        ],
         "paid":  [
          {    
          $match: {status: "Paid"}
        }
        ],
        "total": [
          {
            $match: {status: "Paid"}
          },
          {
             $group: {
               _id: null, 
                total: {
                    $sum: {
                      $subtract: [
                           {
                              $add: [
                                  "$basic_salary",
                                  "$home_allowance",
                                  "$meal_allowance",
                                  "$tour_allowance",
                                  ],
                            },
                           {
                              $add: ["$income_tax", "$health_insurance"],
                           },
                         ],
                      },
                   },   
                }, 
          },
        ],
        "payrollDash": [
          {
            $group: {
              _id: null,
              totalAllowance: {
                  $sum: {              
                        $add: [
                          "$home_allowance",
                           "$meal_allowance",
                           "$tour_allowance"
                        ]                    
                  }
                },  
              averageBasic: {
                $avg: {$sum: [["$basic_salary"]]}
              }      
            }
          }
        ]
        }
       }
          ]).toArray()
      res.send(payrollStat)
    })

    app.get("/dept_payroll", async(req,res) =>{
      const deptPayroll = await PayrollCollection.aggregate([
        {
             $group: {
               _id: {department: "$employee_department", salaryMonth: "$salary_month"}, 
                total: {
                    $sum: {
                      $subtract: [
                           {
                              $add: [
                                  "$basic_salary",
                                  "$home_allowance",
                                  "$meal_allowance",
                                  "$tour_allowance",
                                  ],
                            },
                           {
                              $add: ["$income_tax", "$health_insurance"],
                           },
                         ],
                      },
                   },   
                }, 
          },
          {
            $sort: {
                "_id.salary_month": 1,
            },
        },
      ]).toArray()
      res.send(deptPayroll)
    })

 

    // ----------------------- employee attendence ----------------

    app.get("/attendence", async(req, res) =>{
      const result = await AttendenceCollection.find().toArray()
      res.send(result)
    })

    app.get("/today_stat", async (req, res) => {
     try {
        const OFFICE_START = "09:00";
        const DAY_MS = 24 * 60 * 60 * 1000;
        const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

        // ---------- Date helpers (BD time) ----------
        const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });

        // "YYYY-MM-DD" ke UTC midnight dhore nile weekday BD date er-i thake
        const todayUTC = new Date(`${today}T00:00:00Z`);
        const daysSinceSat = (todayUTC.getUTCDay() + 1) % 7; // Sat=0 ... Fri=6

        // Ei shoptaher Sat theke Thu (6 din, Friday bad)
        const weekDates = Array.from({ length: 6 }, (_, i) =>
            new Date(todayUTC.getTime() - (daysSinceSat - i) * DAY_MS)
                .toISOString()
                .slice(0, 10)
        );

        // Ajker date shoho (Friday hole ajker date weekDates e thakbe na)
        const allDates = [...new Set([...weekDates, today])].sort();

        // ---------- Queries (ekshathe) ----------
        const [attendanceGroups, leaves, totalEmployees] = await Promise.all([
            // Date onujayi present + late count
            AttendenceCollection.aggregate([
                {
                    $match: {
                        attend_date: { $in: allDates },
                        check_in: { $exists: true, $ne: "" },
                    },
                },
                {
                    $group: {
                        _id: "$attend_date",
                        present: { $sum: 1 },
                        late: {
                            $sum: { $cond: [{ $gt: ["$check_in", OFFICE_START] }, 1, 0] },
                        },
                    },
                },
            ]).toArray(),

            // Ei range er shob approved leave ekbar-e
            LeaveCollection.find({
                status: "Approved",
                startDate: { $lte: allDates[allDates.length - 1] },
                endDate: { $gte: allDates[0] },
            }).toArray(),

            EmployeeCollection.countDocuments(),
        ]);

        // ---------- Ek din er stat ber korar helper ----------
        const getDayStat = (date) => {
            const found = attendanceGroups.find((g) => g._id === date);
            const present = found?.present ?? 0;
            const late = found?.late ?? 0;
            const onLeave = leaves.filter(
                (l) => l.startDate <= date && l.endDate >= date
            ).length;
            const absent = Math.max(totalEmployees - present - onLeave, 0);

            return { present, late, onLeave, absent };
        };

        // ---------- Today ----------
        const { present, late, onLeave, absent } = getDayStat(today);

        // ---------- Weekly (Sat-Thu) ----------
        const weekly = weekDates.map((date) => {
            const isFuture = date > today;
            const stat = isFuture
                ? { present: 0, late: 0, absent: 0 }
                : getDayStat(date);

            return {
                day: WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()],
                date,
                Present: stat.present,
                Absent: stat.absent,
                Late: stat.late,
            };
        });

        res.send({ present, absent, late, onLeave, weekly });
        } catch (error) {
            console.error("today_stat error:", error);
            res.status(500).send({ message: "Failed to load attendance stat" });
        }
     });

    app.get("/attendence/:id", async(req, res) =>{
      const id = req.params.id;
      const result = await AttendenceCollection.findOne({employee_id: id})
      res.send(result)
    })

    // "HH:MM" -> minute (aggregation expression)
    const toMin = (f) => ({
      $add: [
          { $multiply: [{ $toInt: { $arrayElemAt: [{ $split: [f, ":"] }, 0] } }, 60] },
          { $toInt: { $arrayElemAt: [{ $split: [f, ":"] }, 1] } },
         ],
     });

    app.get("/monthly_report", async (req, res) => {
     try {
        const nowBD = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
        const search = req.query.search?.trim() || "";
        const month = req.query.month || nowBD.slice(0, 7); // "2026-11"
        const [y, m] = month.split("-").map(Number);
        const OFFICE_START_MIN = 9 * 60;

        // 1) Mash er working date list (Friday bad, future bad)
        const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
        const workingDates = [];
        for (let d = 1; d <= daysInMonth; d++) {
            const date = `${month}-${String(d).padStart(2, "0")}`;
            const isFriday = new Date(`${date}T00:00:00Z`).getUTCDay() === 5;
            if (!isFriday && date <= nowBD) workingDates.push(date);
        }
        // holiday collection thakle ekhane filter koro

        // 2) Employee wise present, late, hours
        const attStats = await AttendenceCollection.aggregate([
            {
                $match: {
                    attend_date: { $in: workingDates },
                    check_in: { $exists: true, $ne: "" },
                },
            },
            {
                $group: {
                    _id: "$employee_id",
                    present: { $sum: 1 },
                    late: { $sum: { $cond: [{ $gt: [toMin("$check_in"), OFFICE_START_MIN] }, 1, 0] } },
                    totalMinutes: {
                        $sum: {
                            $cond: [
                                { $and: [{ $ne: [{ $ifNull: ["$check_out", ""] }, ""] }] },
                                { $max: [{ $subtract: [toMin("$check_out"), toMin("$check_in")] }, 0] },
                                0,
                            ],
                        },
                    },
                },
            },
        ]).toArray();

        // 3) Approved leave (month er sathe overlap)
        const leaves = await LeaveCollection.find({
            status: "Approved",
            startDate: { $lte: workingDates.at(-1) ?? nowBD },
            endDate: { $gte: `${month}-01` },
        }).toArray();

        // 4) Employee list + merge
        // const employees = await EmployeeCollection.find({
        //    employee_id: {
        //    $in: attStats.map((a) => a._id)
        //   }
        // }).toArray();
        const workingDays = workingDates.length;

         const employeeIds = attStats.map(a => a._id);

        const searchQuery = {
            employee_id: { $in: employeeIds }
        };

        if (search) {
            searchQuery.$or = [
                { employee_id: { $regex: search, $options: "i" } },
                { employee_name: { $regex: search, $options: "i" } },
                { name: { $regex: search, $options: "i" } }
            ];
        }

        const employees = await EmployeeCollection.find(searchQuery).toArray();


        const report = employees.map((emp) => {
            const a = attStats.find((s) => s._id === emp.employee_id);
            const present = a?.present ?? 0;
            const late = a?.late ?? 0;
            const mins = a?.totalMinutes ?? 0;

            // oi employee er leave er din (working date er moddhe)
            const leaveDays = workingDates.filter((date) =>
                leaves.some((l) => l.employee_id === emp.employee_id && l.startDate <= date && l.endDate >= date)
            ).length;

            const absent = Math.max(workingDays - present - leaveDays, 0);

            return {
                employee_id: emp.employee_id,
                employee_name: emp.employee_name,
                name: emp.name,
                department: emp.department,
                workingDays,
                present,
                late,
                absent,
                leave: leaveDays,
                totalHours: `${Math.floor(mins / 60)}h ${mins % 60}m`,
                attendanceRate: workingDays ? Number(((present / workingDays) * 100).toFixed(1)) : 0,
            };
         });

        res.send(report);
        } catch (e) {
        console.error(e);
        res.status(500).send({ message: "Failed to load report" });
       }
    });

    app.get("/recent_checkins", async (req, res) => {
      try {
        const limit = Math.min(Math.max(parseInt(req.query.limit) || 5, 1), 50);
        const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });

        const result = await AttendenceCollection.aggregate([
            // shudhu check_in kora record, ajker dine
            {
                $match: {
                    attend_date: today,
                    check_in: { $exists: true, $ne: "" },
                },
            },
            // shobcheye notun check_in age (zero-padded "HH:MM" hole string sort thik kaj kore)
            { $sort: { check_in: -1 } },
            { $limit: limit },
            // employee er info join
            {
                $lookup: {
                    from: "EmployeeCollection", // tomar employee collection er asol nam dao
                    localField: "employee_id",
                    foreignField: "employee_id",
                    as: "emp",
                },
            },
            { $unwind: { path: "$emp", preserveNullAndEmptyArrays: true } },
            {
                $project: {
                    _id: 0,
                    employee_id: 1,
                    employee_name: "$emp.employee_name",
                    department: "$emp.employee_department",
                    attend_date: 1,
                    check_in: 1,
                    check_out: 1,
                    status: 1
                },
            },
        ]).toArray();

         res.send(result);
      } catch (e) {
        console.error(e);
        res.status(500).send({ message: "Failed to load recent check-ins" });
      }
   });  

    app.get("/correction", async(req,res) =>{
      const result = await AttendenceCollection.find({"correction.accStatus" : {$in: ["Pending", "Accepted", "Rejected"]}}).toArray()
      res.send(result)
    })

    app.get("/corr_stat", async(req, res) =>{
      const corr_stat = await AttendenceCollection.aggregate([
        {
        $facet: {
          Pending: [
            {
              $match: {"correction.accStatus": "Pending"}
            },
            {$count: "count"}
          ],
          Accepted: [
            {
              $match: {"correction.accStatus": "Accepted"}
            },
            {$count: "count"}
          ],
          Rejected: [
            {
              $match: {"correction.accStatus": "Rejected"}
            },
            {$count: "count"}
          ],
          
        },
      },
      {
      $project: {
        Pending: {
        $ifNull: [{ $arrayElemAt: ["$Pending.count", 0] }, 0]
      },
      Accepted: {
         $ifNull: [{ $arrayElemAt: ["$Accepted.count", 0] }, 0]
      },
        Rejected: {
        $ifNull: [{ $arrayElemAt: ["$Rejected.count", 0] }, 0]
      }
    }
    }
      ]).toArray()
      res.send(corr_stat)
    })

    app.patch("/correction/:empId/:date", async (req, res) => {
    const { empId, date } = req.params;
    const {accStatus} = req.body;
    const result = await AttendenceCollection.updateOne(
      { employee_id: empId, attend_date: date },
      { $set: 
        { "correction.accStatus": accStatus } 
      }
     );

     res.send(result);
    });

    app.patch("/attendence/:id", async(req,res) =>{
      const id = req.params.id
      const filter = { employee_id: id }
      const correction = req.body
      correction.accStatus = "Pending"
      const result = await AttendenceCollection.updateOne(
       filter,  
      {
        $set: {
        correction: correction
        }   
      }
    )
      res.send(result)
    })

    app.post("/daily_attend", async(req,res) =>{
      const attendence = req.body;
      attendence.shift = "General";
      attendence.break = Number(60)
      const result = await AttendenceCollection.insertOne(attendence)
      res.send(result)
    })

    app.get("/overtime", async(req, res) =>{
      const result = await OvertimeCollection.aggregate([
            {
                $lookup: {
                    from: "EmployeeCollection", 
                    localField: "employee_name", 
                    foreignField: "employee_name",  
                    as: "employee_details" 
                }
            },
            {
                $unwind: "$employee_details" 
            },
        ]).toArray();

        res.send(result);
    })

    app.get("/overtime_stat", async(req,res) =>{
      const ovrtimStat = await OvertimeCollection.aggregate([
        {
          $facet: {
            statTotal: [
              {
                $group: {
                _id: null,
                 total: {$sum:"$extra_hours"},
                 totalPay: {
                    $sum: {
                    $multiply: ["$extra_hours", "$hourly_rate"]
                    }
                  },
                 totalEmpl: {$sum: 1},
                },
              },
            ],
            pending: [
              {
              $match: {status: "pending"}
              },
              {$count: "count"}
            ]
         }
        }
      ]).toArray()
      res.send(ovrtimStat)
    })

    app.post("/overtime", async(req,res) =>{
      const overtime = req.body;
      overtime.created_at = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" })
      const result = await OvertimeCollection.insertOne(overtime)
      res.send(result)
    })

    app.get("/leave", async(req,res) =>{
      const result = await LeaveCollection.find().toArray()
      res.send(result)
    })

    app.get("/leave_stat", async(req, res) =>{
        const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
        const monthPrefix = today.slice(0, 7);          // "2026-11"
        const monthStart = `${monthPrefix}-01`;
        const monthEnd = `${monthPrefix}-31`; 

        const leaveStat = await LeaveCollection.aggregate([
        {
          $facet: {
            leaveToday: [
              {
                $match: {status: "Accepted",startDate: {$lte: today}}
              },
              {$count: "count"}
            ],
            pendings: [
              {
                $match: {status: "Pending"}
              },
              {$count: "count"}
            ],
            thisMonth: [
              {
                $match: {status: "Accepted",startDate: { $gte: monthStart, $lte: monthEnd }}
              },
              {$count: "count"}
            ]
          }
        },
        {
        $project: {
           leaveToday: {
              $cond: [{ $gt: [{ $size: "$leaveToday" }, 0] }, { $arrayElemAt: ["$leaveToday.count", 0] }, 0]
            },
           pendings: {
              $cond: [{ $gt: [{ $size: "$pendings" }, 0] }, { $arrayElemAt: ["$pendings.count", 0] }, 0]
           },
           thisMonth: {
              $cond: [{ $gt: [{ $size: "$thisMonth" }, 0] }, { $arrayElemAt: ["$thisMonth.count", 0] }, 0]
           }
         }
     }
      ]).toArray()
      res.send(leaveStat)
    }
    )

    app.post("/leave", async(req, res) =>{
      const leave = req.body;
      leave.created_at = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" })
      leave.status = "Pending"
      const result = await LeaveCollection.insertOne(leave)
      res.send(result)
    })
    app.patch("/leave/:id", async(req,res) =>{
      const id = req.params.id
      const objId = {_id: new ObjectId(id)}
      const {status} = req.body
      const result = await LeaveCollection.updateOne(
       objId,  
      {
        $set: {
        status: status
        }   
      }
    )
      res.send(result)
    })

    app.patch("/overtime/:id", async(req,res) =>{
       const id = req.params.id
       const objId = {_id: new ObjectId(id)}
       const {status} = req.body
       const result = await OvertimeCollection.updateOne(
        objId,  
        {
          $set: {
          status: status
        }   
      }
    )
      res.send(result)
    })

    // ----------------------- employee reviews --------------------

    app.get("/all_review", async(req,res) =>{
      const result = await PerformanceCollection.find().toArray()
      res.send(result)
    })
    
    app.get("/empl_review", async(req, res) =>{
      const result = await EmployeeCollection.aggregate(
        [
          {
            $lookup: {
              from: "PerformanceCollection",
              localField: "employee_name",
              foreignField: "employee_name",
              as: "reviewInfo"
            }
          },
            {
           $addFields: {
              reviewStatus: {
              $ifNull: [{ $arrayElemAt: ["$reviewInfo.status", 0] }, "Not Completed"],
            },
           }
          },
        ]
      ).toArray()
      res.send(result)
    })

    app.get("/empl_reviews/:id", async(req, res) =>{
     const id = req.params.id;
     const perId = {_id: new ObjectId(id)}
     const result = await PerformanceCollection.findOne(perId)
     res.send(result)
    })
    
    app.post("/empl_reviews", async(req,res) =>{
      const reviews = req.body;
      reviews.created_at = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" })
      const result = await PerformanceCollection.insertOne(reviews)
      res.send(result)
    })

    app.patch("/empl_reviews/:id", async(req,res) =>{
      const id = req.params.id;
      const query = {_id: new ObjectId(id)}
      const {status} = req.body
      const updatedDoc = {
        $set: {
          status: status
        }
      }
      const result = await PerformanceCollection.updateOne(query, updatedDoc)
      res.send(result)
    })
    // ------------ promotion api-----------

    app.get("/promotion", async(req,res) =>{
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 7, 100);
    const skip = (page - 1) * limit;

    const [result, total] = await Promise.all([
        PromotionCollection
            .find({}, {
                projection: {
                    employee_id: 1,
                    employee_name: 1,
                    current_designation: 1,
                    new_designation: 1,
                    promotion_date: 1,
                    effective_date: 1,
                },
            })
            .sort({ _id: -1 })
            .skip(skip)
            .limit(limit)
            .toArray(),
        PromotionCollection.estimatedDocumentCount(),
      ]);

      res.send({
        result,
        total,
        TotalPages: Math.ceil(total / limit),
        currentPage: page,
      });
    })
    
    app.post("/promotion", async(req,res) =>{
      const promotion = req.body;
      const result = await PromotionCollection.insertOne(promotion)
      res.send(result)
    })

    // ----------- Confirmation APi -------------
    app.get("/confirm", async(req,res) =>{
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 7, 100);
    const skip = (page - 1) * limit;

    const [result, total] = await Promise.all([
        ConfirmationCollection
            .find({}, {
                projection: {
                    employee_id: 1,
                    employee_name: 1,
                    employee_department: 1,
                    employee_designation: 1,
                    joining_date: 1,
                    confirmation_date: 1,
                },
            })
            .sort({ _id: -1 })
            .skip(skip)
            .limit(limit)
            .toArray(),
        ConfirmationCollection.estimatedDocumentCount(),
      ]);

      res.send({
        result,
        total,
        TotalPages: Math.ceil(total / limit),
        currentPage: page,
      });
    })
    
    app.post("/confirm", async(req,res) =>{
      const confirmation = req.body;
      confirmation.created_at = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" })
      const result = await ConfirmationCollection.insertOne(confirmation)
      res.send(result)
    })

    app.get("/recruit", async(req,res) =>{
      const result = await RecruitmentCollection.find().toArray()
      res.send(result)
    })

    app.get("/rec_details/:id", async(req,res) =>{
      const {id} = req.params;
      console.log(id)
      const jobs = {_id: new ObjectId(id)}
      const result = await RecruitmentCollection.findOne(jobs)
      res.send(result)
    })

    app.post("/recruitment", async(req,res) =>{
      const recruitment = req.body;
      recruitment.created_at = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" })
      const result = await RecruitmentCollection.insertOne(recruitment)
      res.send(result)
    })

    app.post("/perform", async(req,res) =>{
      const performance = req.body;
      performance.created_at = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" })
      const result = await ConfirmationCollection.insertOne(performance)
      res.send(result)
    })



    console.log("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.dir(err);
  }
}


connectToMongoDB()

app.get('/', (req, res) => {
  res.send('Hello World!');
});

app.listen(port, () => {
  console.log(`App listening on port ${port}`);
});